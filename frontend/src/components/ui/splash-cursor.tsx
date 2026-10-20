/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * SplashCursor —— 指针流体拖尾（改编自 React Bits 的 `SplashCursor`）。
 *
 * 这是一个 WebGL 流体模拟（Navier-Stokes，Jacobi 压力求解 + 涡度约束），
 * 跟随鼠标/触摸在页面上留下可扩散、可消散的「墨迹」。
 *
 * ## 相对原版的刻意改动（改前先读）
 *
 * 1. **TS 化 + 少量 `any`**：整套 GL 代码（shader 编译、FBO、uniform 绑定）在
 *    `strict` 下逐个标注类型只会增加噪声，且 WebGL1/2 的常量枚举并不兼容。
 *    本文件顶部对 `@typescript-eslint/no-explicit-any` 做了文件级豁免，
 *    **仅在 GL 交互层使用 `any`**，对外 props 仍是完整类型。
 *
 * 2. **reduced-motion 直接不渲染**：流体是纯装饰、且属于「持续运动」类动效，
 *    在 `prefers-reduced-motion: reduce` 下必须完全关闭（不是降级）。
 *
 * 3. **触屏设备不渲染**：流体模拟对 GPU 是持续负载，触屏设备（`pointer: coarse`）
 *    上收益低、耗电高，直接跳过；桌面指针（`pointer: fine`）才启用。
 *
 * 4. **多色色板 + `mix-blend-mode: multiply`**：本产品是「暖纸」浅色底，高饱和彩色直接
 *    叠加会压垮正文对比度。改为「受控多色色板 + `multiply`」——相当于宣纸上层层晕开的
 *    彩墨，只做加深、永不提亮，**正文对比度只增不减**。
 *    ⚠️ 原版 `rainbowMode` 走的是 `HSVtoRGB(random, 1.0, 1.0)`（满饱和 + 满亮度），
 *    在浅色底上像霓虹灯，**不适合本产品**。需要多彩请用 `palette` 传定制色板。
 *    ⚠️ **`multiply` 的可见强度只取决于染料的「色度」，与亮度无关**；而原版的
 *    display shader 会把浓染料**钳成纯白**（8 位画布 + premultipliedAlpha）→ 浅色底上
 *    表现为「笔迹内部完全发白」。已在 shader 内按 `k = 1 / max(c)` 归一化修正。
 *    **改这个 shader 前务必先读 `displayShaderSource` 上方的长注释。**
 *
 * 5. **新增 `palette` prop**：色板内**相邻两色之间随机插值** + 亮度轻微抖动 →
 *    连续、柔和、有层次的色域，而不是「N 个离散色」的机械感。优先级高于
 *    `color` / `rainbowMode`。
 *    ⚠️ 色板项的**饱和度是硬指标**：低饱和色板在浅色底上只会「洗淡」纸面。
 *
 * 6. **分辨率下调**：`DYE_RESOLUTION` 1440 → 1024，`SIM_RESOLUTION` 128 → 96。
 *    观感几乎无差别，但移动 GPU / 集显上的帧率明显更稳。
 *
 * 7. **浅色底专用参数**：`DENSITY_DISSIPATION` 3.5 → 3.0、`COLOR_UPDATE_SPEED` 10 → 3。
 *    原版两个值都是为**深色底**调的（深底上「淡」和「灰」都不是缺点），
 *    浅色底上会让整条笔迹糊成灰白水渍。逐项理由见各自常量上方的注释。
 *
 * 8. **层级：`z-index: 0` —— 浮在「画布」之上、所有内容之下**（2026-10-13 由 1 下调）。
 *    `multiply` 的混合对象是**它下方的像素**，所以层级越高、被它染色的东西越多：
 *    放在 `z-index: 1` 时，它会连**卡片和正文**一起加深，读起来像「文字被泼了墨」。
 *    降到 0 后，它与各 `position: relative`（`z-index: auto`）的 section **同层**，
 *    靠**文档顺序**排在它们之前 → 被 section 的内容自然遮住，
 *    只在段落的空白处（即 body 的暖纸底 + 噪点纹理）显影。
 *    ⚠️ 用 `0` 而**不是负值**：负值会跑到**祖先元素的背景**之下，祖先一旦铺了底色就直接
 *    隐形；而「祖先有没有铺底」不在本组件的控制范围内 —— 0 只依赖文档顺序，稳得多。
 *    ⚠️ 这条依赖两个前提，改落地页结构时要一起看：
 *      ① 各**浅色** section 不能铺不透明背景（否则整段把墨迹挡在外面，白改）；
 *      ② **深色** section 自带 `z-10`（见 `LandingImmersive` / `LandingFooter`）。
 */

import { useEffect, useRef, useState } from 'react';

export interface SplashCursorProps {
  /** 流体颜色（hex）。仅当未提供 `palette`、且 `rainbowMode` 为 false 时生效。 */
  color?: string;
  /**
   * 多色色板（hex 数组）。**优先级高于 `color` / `rainbowMode`。**
   *
   * 每次刷新笔触时，会在色板**相邻两项之间随机插值**并叠加轻微亮度抖动，
   * 得到连续、柔和、有层次的色域 —— 而不是「只有 N 种颜色」的机械感。
   *
   * ⚠️ 请按**色相顺序**排列成一条线性色相坡（如 暖橙 → 玫 → 紫 → 蓝 → 绿），
   * 且首尾不要构成大幅跨色：相邻两项之间是直接 RGB 插值，若相邻色相距太远
   * （尤其是互补色）中间会插出低饱和的灰。
   */
  palette?: string[];
  /** 是否使用随机彩虹色（满饱和霓虹）。默认关闭。 */
  rainbowMode?: boolean;
  /** 渲染强度：直接乘在 `SPLAT_FORCE` 上。1 = 原版力度。 */
  intensity?: number;
  /**
   * 墨色浓度倍数。
   *
   * ⚠️ 原版取 0.15 —— 那是为**深色底**调的：染料很淡、靠叠加慢慢累积，
   * 在深色页面上呈微光。本产品是**浅色暖纸底**，同样的浓度乘上去后
   * `alpha = max(r,g,b) ≈ 0.075`，再经过 `mix-blend-mode: multiply` 几乎不可见
   * （实测：划过整屏，画面毫无变化）。浅色底需要明显更高的浓度才能读成「墨迹」。
   */
  colorBoost?: number;
  /** 画布整体透明度。 */
  opacity?: number;
}

const SIM_RESOLUTION = 96;
const DYE_RESOLUTION = 768;
const CAPTURE_RESOLUTION = 512;

/**
 * 染料消散速率。
 *
 * ⚠️ 原版 3.5 是为**深色底**调的：深色页上「淡」本身就是优点。浅色暖纸底
 * 情况不同 —— 太淡就只剩「把纸洗淡」的效果（见 `displayShaderSource` 的推导：
 * 可见强度只取决于染料**色度**）。但**不要**为了「更浓」把它压得太低：
 * 染料越浓越容易在核心累积到过曝，而修正前的过曝会直接变成纯白。
 * 归一化修正（shader 内 `k = 1 / max(c)`）之后过曝不再致命，这里可以贴近原版。
 * 实测（`.verify-landing/cursor-sweep3.cjs`，纯平纸底、同一轨迹）：
 * 3.0 时「变灰」像素 0%、「变饱和」51.6%，是浓淡与柔和度的平衡点。
 */
const DENSITY_DISSIPATION = 3.0;
const VELOCITY_DISSIPATION = 2;
const PRESSURE = 0.1;
const PRESSURE_ITERATIONS = 14;
const CURL = 3;
const SPLAT_RADIUS = 0.2;
const BASE_SPLAT_FORCE = 6000;
const SHADING = true;

/**
 * 换色频率（次/秒）。
 *
 * ⚠️ 原版 10 —— 每 0.1s 换一次染料色。一条 1 秒的笔迹横跨约 10 种色相，
 * 在流体里叠加后会**平均成中性灰**，而 `multiply` 对中性灰的响应恰好是 0
 * → 只剩一片灰白水渍。原版在深色底上看不出问题（灰在深底上不显脏）。
 * 浅色底需要「一条笔迹落在一两种色相内」，故降到 3（约 0.33s 一换）：
 * 既留住颜色，又比 1.1 时更有层次、不呆板。
 */
const COLOR_UPDATE_SPEED = 3;

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface Pointer {
  id: number;
  texcoordX: number;
  texcoordY: number;
  prevTexcoordX: number;
  prevTexcoordY: number;
  deltaX: number;
  deltaY: number;
  down: boolean;
  moved: boolean;
  color: RGB;
}

function createPointer(): Pointer {
  return {
    id: -1,
    texcoordX: 0,
    texcoordY: 0,
    prevTexcoordX: 0,
    prevTexcoordY: 0,
    deltaX: 0,
    deltaY: 0,
    down: false,
    moved: false,
    color: { r: 0, g: 0, b: 0 },
  };
}

export function SplashCursor({
  color = '#7F6141',
  palette = [],
  rainbowMode = false,
  intensity = 1,
  colorBoost = 0.15,
  opacity = 0.55,
}: SplashCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const [enabled, setEnabled] = useState(false);

  /**
   * 色板的「内容指纹」。
   *
   * ⚠️ 不能把 `palette` 数组本身放进下面那个 effect 的依赖：调用方通常直接写数组
   * 字面量，每次渲染都是新引用 → effect 每帧重跑 → WebGL 上下文被反复销毁重建，
   * 页面直接卡死。改用内容字符串做依赖，内容不变就不会重跑。
   */
  const paletteKey = palette.join(',');

  /**
   * 是否启用：仅在**桌面指针设备**且**未开启 reduced-motion** 时才渲染。
   *
   * ⚠️ 必须在 effect 里判定并写进 state，而不是在渲染期直接读 `matchMedia`
   * （react-hooks 的纯度规则会拦下渲染期的非纯调用）。用 state 而不是在
   * 主 effect 里 early-return，是因为主 effect 的依赖是 `[]` —— 首帧返回后
   * 不会因为条件变化重跑，画布会永远建不起来。
   */
  useEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const finePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
    if (!reduceMotion && finePointer) setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    // ⚠️ 必须重新绑定成非空类型：下面大量 WebGL 逻辑写在**函数声明**里（会被提升），
    // TS 不会把 `canvasEl` 的空值收窄带进提升的函数体，直接引用会报 TS18047。
    const canvas: HTMLCanvasElement = canvasEl;

    let isActive = true;

    const config = {
      SIM_RESOLUTION,
      DYE_RESOLUTION,
      CAPTURE_RESOLUTION,
      DENSITY_DISSIPATION,
      VELOCITY_DISSIPATION,
      PRESSURE,
      PRESSURE_ITERATIONS,
      CURL,
      SPLAT_RADIUS,
      SPLAT_FORCE: BASE_SPLAT_FORCE * intensity,
      SHADING,
      COLOR_UPDATE_SPEED,
      PAUSED: false,
      BACK_COLOR: { r: 0.5, g: 0, b: 0 },
      TRANSPARENT: true,
      RAINBOW_MODE: rainbowMode,
      COLOR: color,
      COLOR_BOOST: colorBoost,
      PALETTE: paletteKey ? paletteKey.split(',') : [],
    };

    const pointers: Pointer[] = [createPointer()];

    const { gl, ext } = getWebGLContext(canvas);
    if (!ext.supportLinearFiltering) {
      config.DYE_RESOLUTION = 256;
      config.SHADING = false;
    }

    function getWebGLContext(canvasEl: HTMLCanvasElement): { gl: any; ext: any } {
      const params: WebGLContextAttributes = {
        alpha: true,
        depth: false,
        stencil: false,
        antialias: false,
        preserveDrawingBuffer: false,
      };
      let glCtx: any = canvasEl.getContext('webgl2', params);
      const isWebGL2 = !!glCtx;
      if (!isWebGL2) {
        glCtx =
          canvasEl.getContext('webgl', params) ||
          canvasEl.getContext('experimental-webgl', params);
      }

      let halfFloat: any;
      let supportLinearFiltering: any;
      if (isWebGL2) {
        glCtx.getExtension('EXT_color_buffer_float');
        supportLinearFiltering = glCtx.getExtension('OES_texture_float_linear');
      } else {
        halfFloat = glCtx.getExtension('OES_texture_half_float');
        supportLinearFiltering = glCtx.getExtension('OES_texture_half_float_linear');
      }
      glCtx.clearColor(0.0, 0.0, 0.0, 1.0);

      const halfFloatTexType = isWebGL2 ? glCtx.HALF_FLOAT : halfFloat && halfFloat.HALF_FLOAT_OES;
      let formatRGBA: any;
      let formatRG: any;
      let formatR: any;

      if (isWebGL2) {
        formatRGBA = getSupportedFormat(glCtx, glCtx.RGBA16F, glCtx.RGBA, halfFloatTexType);
        formatRG = getSupportedFormat(glCtx, glCtx.RG16F, glCtx.RG, halfFloatTexType);
        formatR = getSupportedFormat(glCtx, glCtx.R16F, glCtx.RED, halfFloatTexType);
      } else {
        formatRGBA = getSupportedFormat(glCtx, glCtx.RGBA, glCtx.RGBA, halfFloatTexType);
        formatRG = getSupportedFormat(glCtx, glCtx.RGBA, glCtx.RGBA, halfFloatTexType);
        formatR = getSupportedFormat(glCtx, glCtx.RGBA, glCtx.RGBA, halfFloatTexType);
      }

      return {
        gl: glCtx,
        ext: {
          formatRGBA,
          formatRG,
          formatR,
          halfFloatTexType,
          supportLinearFiltering,
        },
      };
    }

    function getSupportedFormat(glCtx: any, internalFormat: number, format: number, type: number): any {
      if (!supportRenderTextureFormat(glCtx, internalFormat, format, type)) {
        switch (internalFormat) {
          case glCtx.R16F:
            return getSupportedFormat(glCtx, glCtx.RG16F, glCtx.RG, type);
          case glCtx.RG16F:
            return getSupportedFormat(glCtx, glCtx.RGBA16F, glCtx.RGBA, type);
          default:
            return null;
        }
      }
      return { internalFormat, format };
    }

    function supportRenderTextureFormat(
      glCtx: any,
      internalFormat: number,
      format: number,
      type: number,
    ): boolean {
      const texture = glCtx.createTexture();
      glCtx.bindTexture(glCtx.TEXTURE_2D, texture);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.NEAREST);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.NEAREST);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
      glCtx.texImage2D(glCtx.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
      const fbo = glCtx.createFramebuffer();
      glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, fbo);
      glCtx.framebufferTexture2D(glCtx.FRAMEBUFFER, glCtx.COLOR_ATTACHMENT0, glCtx.TEXTURE_2D, texture, 0);
      const status = glCtx.checkFramebufferStatus(glCtx.FRAMEBUFFER);
      return status === glCtx.FRAMEBUFFER_COMPLETE;
    }

    /**
     * ⚠️ 刻意用**工厂函数**而不是 `class`：react-hooks 的编译器无法分析
     * 「组件/hook 内联 class 声明」，会整段跳过检查（`react-hooks/unsupported-syntax`）。
     * 工厂闭包在语义上等价，且能被静态分析覆盖。
     */
    const makeMaterial = (vertexShader: any, fragmentShaderSource: string) => {
      const programs: any[] = [];
      let activeProgram: any = null;
      let uniforms: any = [];
      return {
        get uniforms() {
          return uniforms;
        },
        setKeywords(keywords: string[]) {
          let hash = 0;
          for (let i = 0; i < keywords.length; i++) hash += hashCode(keywords[i]);
          let program = programs[hash];
          if (program == null) {
            const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource, keywords);
            program = createProgram(vertexShader, fragmentShader);
            programs[hash] = program;
          }
          if (program === activeProgram) return;
          uniforms = getUniforms(program);
          activeProgram = program;
        },
        bind() {
          gl.useProgram(activeProgram);
        },
      };
    };

    const makeProgram = (vertexShader: any, fragmentShader: any) => {
      const program = createProgram(vertexShader, fragmentShader);
      const uniforms = getUniforms(program);
      return {
        uniforms,
        bind() {
          gl.useProgram(program);
        },
      };
    };

    function createProgram(vertexShader: any, fragmentShader: any) {
      const program = gl.createProgram();
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.trace(gl.getProgramInfoLog(program));
      return program;
    }

    function getUniforms(program: any) {
      const uniforms: any = [];
      const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < uniformCount; i++) {
        const uniformName = gl.getActiveUniform(program, i).name;
        uniforms[uniformName] = gl.getUniformLocation(program, uniformName);
      }
      return uniforms;
    }

    function compileShader(type: number, source: string, keywords?: string[] | null) {
      let src = source;
      src = addKeywords(src, keywords);
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.trace(gl.getShaderInfoLog(shader));
      return shader;
    }

    function addKeywords(source: string, keywords?: string[] | null) {
      if (!keywords) return source;
      let keywordsString = '';
      keywords.forEach((keyword) => {
        keywordsString += '#define ' + keyword + '\n';
      });
      return keywordsString + source;
    }

    const baseVertexShader = compileShader(
      gl.VERTEX_SHADER,
      `
        precision highp float;
        attribute vec2 aPosition;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform vec2 texelSize;

        void main () {
            vUv = aPosition * 0.5 + 0.5;
            vL = vUv - vec2(texelSize.x, 0.0);
            vR = vUv + vec2(texelSize.x, 0.0);
            vT = vUv + vec2(0.0, texelSize.y);
            vB = vUv - vec2(0.0, texelSize.y);
            gl_Position = vec4(aPosition, 0.0, 1.0);
        }
      `,
    );

    const copyShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision mediump float;
        precision mediump sampler2D;
        varying highp vec2 vUv;
        uniform sampler2D uTexture;

        void main () {
            gl_FragColor = texture2D(uTexture, vUv);
        }
      `,
    );

    const clearShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision mediump float;
        precision mediump sampler2D;
        varying highp vec2 vUv;
        uniform sampler2D uTexture;
        uniform float value;

        void main () {
            gl_FragColor = value * texture2D(uTexture, vUv);
        }
      `,
    );

    /**
     * ⚠️ 「流体发白」的两条根因（改前必读）────────────────────────────────────
     *
     * 【根因 1 · 帧缓冲钳位吃掉色相】—— 直接原因，已在本 shader 内修正。
     * 染料纹理是 RGBA16F（浮点，可远大于 1），但**画布是 8 位定点**，帧缓冲会把
     * 片元输出**逐通道硬钳到 [0,1]**；浏览器随后按 `premultipliedAlpha = true`
     * 把钳过的值解读成「颜色 = rgb / a」。于是 c = (2.5, 1.2, 2.0) 这种
     * 「粉色但很浓」的染料被钳成 (1,1,1,1) = **纯白**。
     * 表现就是：笔迹越浓越白，与染料本来的颜色无关 —— 即「内部完全发白」。
     * 修正：写帧缓冲前先乘 `k = 1 / max(c)` 把 max(c) 压到 1。
     *
     * 【根因 2 · 色相被平均成灰】—— 次要原因，靠参数抑制。
     * 外层是 `mix-blend-mode: multiply`，合成后每通道的加深量
     *     = a - c_channel = max(c) - c_channel
     * 即**可见强度只取决于染料的色度（chroma）**，与亮度无关：
     *   · 染料是中性灰 → 三通道相等 → 加深量 0 → **完全不可见**；
     *   · 色相沿笔迹频繁切换（原版 `COLOR_UPDATE_SPEED = 10`）→ 多种色相在
     *     流体里互相叠加平均成中性灰 → 同样只剩一片灰白水渍。
     * 抑制：降 `COLOR_UPDATE_SPEED`、降 `DENSITY_DISSIPATION`、提色板饱和度。
     *
     * 对策**不是**改混合模式 —— `multiply` 是对的，且是全站唯一能保证
     * 「正文对比度只增不减」的模式。
     * 验证脚本：`.verify-landing/cursor-sweep.cjs`、`cursor-flat-test.cjs`。
     */
    const displayShaderSource = `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uTexture;
      uniform vec2 texelSize;

      vec3 linearToGamma (vec3 color) {
          color = max(color, vec3(0));
          return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0));
      }

      void main () {
          vec3 c = texture2D(uTexture, vUv).rgb;
          #ifdef SHADING
              vec3 lc = texture2D(uTexture, vL).rgb;
              vec3 rc = texture2D(uTexture, vR).rgb;
              vec3 tc = texture2D(uTexture, vT).rgb;
              vec3 bc = texture2D(uTexture, vB).rgb;

              float dx = length(rc) - length(lc);
              float dy = length(tc) - length(bc);

              vec3 n = normalize(vec3(dx, dy, length(texelSize)));
              vec3 l = vec3(0.0, 0.0, 1.0);

              float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
              c *= diffuse;
          #endif

          // 关键修正：写帧缓冲前必须先按 a 归一化（详见上方 JS 注释）。
          // 染料纹理是 RGBA16F（浮点，可远大于 1），但画布是 8 位定点，
          // 帧缓冲会把片元输出逐通道硬钳到 [0,1]；浏览器随后按
          // premultipliedAlpha = true 把钳过的值解读为「颜色 = rgb / a」。
          // 于是 c = (2.5, 1.2, 2.0) 这种「粉色但很浓」的染料会被钳成
          // (1, 1, 1, 1) = 纯白，色相彻底丢失 —— 这就是笔迹「内部完全发白」
          // 的直接原因（越浓越白，与染料本来的颜色无关）。
          // 先乘 k = 1/a 把 max(c) 压到 1：颜色 c/a（归一化色相）完整保留，
          // 不透明度落到 min(a, 1)。淡染料（a <= 1）走 k = 1，行为与原来一致。
          float a = max(c.r, max(c.g, c.b));
          float k = a > 1.0 ? 1.0 / a : 1.0;
          gl_FragColor = vec4(c * k, a * k);
      }
    `;

    const splatShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision highp float;
        precision highp sampler2D;
        varying vec2 vUv;
        uniform sampler2D uTarget;
        uniform float aspectRatio;
        uniform vec3 color;
        uniform vec2 point;
        uniform float radius;

        void main () {
            vec2 p = vUv - point.xy;
            p.x *= aspectRatio;
            vec3 splat = exp(-dot(p, p) / radius) * color;
            vec3 base = texture2D(uTarget, vUv).xyz;
            gl_FragColor = vec4(base + splat, 1.0);
        }
      `,
    );

    const advectionShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision highp float;
        precision highp sampler2D;
        varying vec2 vUv;
        uniform sampler2D uVelocity;
        uniform sampler2D uSource;
        uniform vec2 texelSize;
        uniform vec2 dyeTexelSize;
        uniform float dt;
        uniform float dissipation;

        vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
            vec2 st = uv / tsize - 0.5;
            vec2 iuv = floor(st);
            vec2 fuv = fract(st);

            vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
            vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
            vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
            vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);

            return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
        }

        void main () {
            #ifdef MANUAL_FILTERING
                vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
                vec4 result = bilerp(uSource, coord, dyeTexelSize);
            #else
                vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
                vec4 result = texture2D(uSource, coord);
            #endif
            float decay = 1.0 + dissipation * dt;
            gl_FragColor = result / decay;
        }
      `,
      ext.supportLinearFiltering ? null : ['MANUAL_FILTERING'],
    );

    const divergenceShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision mediump float;
        precision mediump sampler2D;
        varying highp vec2 vUv;
        varying highp vec2 vL;
        varying highp vec2 vR;
        varying highp vec2 vT;
        varying highp vec2 vB;
        uniform sampler2D uVelocity;

        void main () {
            float L = texture2D(uVelocity, vL).x;
            float R = texture2D(uVelocity, vR).x;
            float T = texture2D(uVelocity, vT).y;
            float B = texture2D(uVelocity, vB).y;

            vec2 C = texture2D(uVelocity, vUv).xy;
            if (vL.x < 0.0) { L = -C.x; }
            if (vR.x > 1.0) { R = -C.x; }
            if (vT.y > 1.0) { T = -C.y; }
            if (vB.y < 0.0) { B = -C.y; }

            float div = 0.5 * (R - L + T - B);
            gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
        }
      `,
    );

    const curlShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision mediump float;
        precision mediump sampler2D;
        varying highp vec2 vUv;
        varying highp vec2 vL;
        varying highp vec2 vR;
        varying highp vec2 vT;
        varying highp vec2 vB;
        uniform sampler2D uVelocity;

        void main () {
            float L = texture2D(uVelocity, vL).y;
            float R = texture2D(uVelocity, vR).y;
            float T = texture2D(uVelocity, vT).x;
            float B = texture2D(uVelocity, vB).x;
            float vorticity = R - L - T + B;
            gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
        }
      `,
    );

    const vorticityShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision highp float;
        precision highp sampler2D;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform sampler2D uVelocity;
        uniform sampler2D uCurl;
        uniform float curl;
        uniform float dt;

        void main () {
            float L = texture2D(uCurl, vL).x;
            float R = texture2D(uCurl, vR).x;
            float T = texture2D(uCurl, vT).x;
            float B = texture2D(uCurl, vB).x;
            float C = texture2D(uCurl, vUv).x;

            vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
            force /= length(force) + 0.0001;
            force *= curl * C;
            force.y *= -1.0;

            vec2 velocity = texture2D(uVelocity, vUv).xy;
            velocity += force * dt;
            velocity = min(max(velocity, -1000.0), 1000.0);
            gl_FragColor = vec4(velocity, 0.0, 1.0);
        }
      `,
    );

    const pressureShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision mediump float;
        precision mediump sampler2D;
        varying highp vec2 vUv;
        varying highp vec2 vL;
        varying highp vec2 vR;
        varying highp vec2 vT;
        varying highp vec2 vB;
        uniform sampler2D uPressure;
        uniform sampler2D uDivergence;

        void main () {
            float L = texture2D(uPressure, vL).x;
            float R = texture2D(uPressure, vR).x;
            float T = texture2D(uPressure, vT).x;
            float B = texture2D(uPressure, vB).x;
            float C = texture2D(uPressure, vUv).x;
            float divergence = texture2D(uDivergence, vUv).x;
            float pressure = (L + R + B + T - divergence) * 0.25;
            gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
        }
      `,
    );

    const gradientSubtractShader = compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision mediump float;
        precision mediump sampler2D;
        varying highp vec2 vUv;
        varying highp vec2 vL;
        varying highp vec2 vR;
        varying highp vec2 vT;
        varying highp vec2 vB;
        uniform sampler2D uPressure;
        uniform sampler2D uVelocity;

        void main () {
            float L = texture2D(uPressure, vL).x;
            float R = texture2D(uPressure, vR).x;
            float T = texture2D(uPressure, vT).x;
            float B = texture2D(uPressure, vB).x;
            vec2 velocity = texture2D(uVelocity, vUv).xy;
            velocity.xy -= vec2(R - L, T - B);
            gl_FragColor = vec4(velocity, 0.0, 1.0);
        }
      `,
    );

    const blit = (() => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(0);
      return (target: any, clear = false) => {
        if (target == null) {
          gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        } else {
          gl.viewport(0, 0, target.width, target.height);
          gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        }
        if (clear) {
          gl.clearColor(0.0, 0.0, 0.0, 1.0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      };
    })();

    let dye: any;
    let velocity: any;
    let divergence: any;
    let curl: any;
    let pressure: any;

    const copyProgram = makeProgram(baseVertexShader, copyShader);
    const clearProgram = makeProgram(baseVertexShader, clearShader);
    const splatProgram = makeProgram(baseVertexShader, splatShader);
    const advectionProgram = makeProgram(baseVertexShader, advectionShader);
    const divergenceProgram = makeProgram(baseVertexShader, divergenceShader);
    const curlProgram = makeProgram(baseVertexShader, curlShader);
    const vorticityProgram = makeProgram(baseVertexShader, vorticityShader);
    const pressureProgram = makeProgram(baseVertexShader, pressureShader);
    const gradienSubtractProgram = makeProgram(baseVertexShader, gradientSubtractShader);
    const displayMaterial = makeMaterial(baseVertexShader, displayShaderSource);

    function initFramebuffers() {
      const simRes = getResolution(config.SIM_RESOLUTION);
      const dyeRes = getResolution(config.DYE_RESOLUTION);
      const texType = ext.halfFloatTexType;
      const rgba = ext.formatRGBA;
      const rg = ext.formatRG;
      const r = ext.formatR;
      const filtering = ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
      gl.disable(gl.BLEND);

      if (!dye)
        dye = createDoubleFBO(dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);
      else dye = resizeDoubleFBO(dye, dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);

      if (!velocity)
        velocity = createDoubleFBO(simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering);
      else
        velocity = resizeDoubleFBO(
          velocity,
          simRes.width,
          simRes.height,
          rg.internalFormat,
          rg.format,
          texType,
          filtering,
        );

      divergence = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
      curl = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
      pressure = createDoubleFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
    }

    function createFBO(w: number, h: number, internalFormat: number, format: number, type: number, param: number) {
      gl.activeTexture(gl.TEXTURE0);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const texelSizeX = 1.0 / w;
      const texelSizeY = 1.0 / h;
      return {
        texture,
        fbo,
        width: w,
        height: h,
        texelSizeX,
        texelSizeY,
        attach(id: number) {
          gl.activeTexture(gl.TEXTURE0 + id);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          return id;
        },
      };
    }

    function createDoubleFBO(
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      param: number,
    ) {
      let fbo1 = createFBO(w, h, internalFormat, format, type, param);
      let fbo2 = createFBO(w, h, internalFormat, format, type, param);
      return {
        width: w,
        height: h,
        texelSizeX: fbo1.texelSizeX,
        texelSizeY: fbo1.texelSizeY,
        get read() {
          return fbo1;
        },
        set read(value) {
          fbo1 = value;
        },
        get write() {
          return fbo2;
        },
        set write(value) {
          fbo2 = value;
        },
        swap() {
          const temp = fbo1;
          fbo1 = fbo2;
          fbo2 = temp;
        },
      };
    }

    function resizeFBO(
      target: any,
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      param: number,
    ) {
      const newFBO = createFBO(w, h, internalFormat, format, type, param);
      copyProgram.bind();
      gl.uniform1i(copyProgram.uniforms.uTexture, target.attach(0));
      blit(newFBO);
      return newFBO;
    }

    function resizeDoubleFBO(
      target: any,
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      param: number,
    ) {
      if (target.width === w && target.height === h) return target;
      target.read = resizeFBO(target.read, w, h, internalFormat, format, type, param);
      target.write = createFBO(w, h, internalFormat, format, type, param);
      target.width = w;
      target.height = h;
      target.texelSizeX = 1.0 / w;
      target.texelSizeY = 1.0 / h;
      return target;
    }

    function updateKeywords() {
      const displayKeywords: string[] = [];
      if (config.SHADING) displayKeywords.push('SHADING');
      displayMaterial.setKeywords(displayKeywords);
    }

    updateKeywords();
    initFramebuffers();
    let lastUpdateTime = Date.now();
    let colorUpdateTimer = 0.0;

    // 空闲 / 滚动中跳过整帧流体模拟：墨迹散尽后继续每帧跑 6 个 pass 纯属浪费，
    // 滚动时更是和页面合成抢 GPU（首屏下滑卡顿的主因之一）。
    let lastActive = Date.now();
    let lastScroll = 0;
    const markActive = () => {
      lastActive = Date.now();
    };
    const markScroll = () => {
      lastScroll = Date.now();
    };
    window.addEventListener('pointermove', markActive, { passive: true });
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('touchstart', markActive, { passive: true });
    window.addEventListener('scroll', markScroll, { passive: true });

    function updateFrame() {
      if (!isActive) return;
      const nowMs = Date.now();
      if (nowMs - lastActive > 5000 || nowMs - lastScroll < 140) {
        lastUpdateTime = nowMs;
        animationFrameId.current = requestAnimationFrame(updateFrame);
        return;
      }
      const dt = calcDeltaTime();
      if (resizeCanvas()) initFramebuffers();
      updateColors(dt);
      applyInputs();
      step(dt);
      render(null);
      animationFrameId.current = requestAnimationFrame(updateFrame);
    }

    function calcDeltaTime() {
      const now = Date.now();
      let dt = (now - lastUpdateTime) / 1000;
      dt = Math.min(dt, 0.016666);
      lastUpdateTime = now;
      return dt;
    }

    function resizeCanvas() {
      const width = scaleByPixelRatio(canvas.clientWidth);
      const height = scaleByPixelRatio(canvas.clientHeight);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        return true;
      }
      return false;
    }

    function updateColors(dt: number) {
      colorUpdateTimer += dt * config.COLOR_UPDATE_SPEED;
      if (colorUpdateTimer >= 1) {
        colorUpdateTimer = wrap(colorUpdateTimer, 0, 1);
        pointers.forEach((p) => {
          p.color = generateColor();
        });
      }
    }

    function applyInputs() {
      pointers.forEach((p) => {
        if (p.moved) {
          p.moved = false;
          splatPointer(p);
        }
      });
    }

    function step(dt: number) {
      gl.disable(gl.BLEND);
      curlProgram.bind();
      gl.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(curl);

      vorticityProgram.bind();
      gl.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
      gl.uniform1f(vorticityProgram.uniforms.curl, config.CURL);
      gl.uniform1f(vorticityProgram.uniforms.dt, dt);
      blit(velocity.write);
      velocity.swap();

      divergenceProgram.bind();
      gl.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(divergence);

      clearProgram.bind();
      gl.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
      gl.uniform1f(clearProgram.uniforms.value, config.PRESSURE);
      blit(pressure.write);
      pressure.swap();

      pressureProgram.bind();
      gl.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
      for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
        gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
        blit(pressure.write);
        pressure.swap();
      }

      gradienSubtractProgram.bind();
      gl.uniform2f(gradienSubtractProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(gradienSubtractProgram.uniforms.uPressure, pressure.read.attach(0));
      gl.uniform1i(gradienSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      advectionProgram.bind();
      gl.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      if (!ext.supportLinearFiltering)
        gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, velocity.texelSizeX, velocity.texelSizeY);
      const velocityId = velocity.read.attach(0);
      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
      gl.uniform1i(advectionProgram.uniforms.uSource, velocityId);
      gl.uniform1f(advectionProgram.uniforms.dt, dt);
      gl.uniform1f(advectionProgram.uniforms.dissipation, config.VELOCITY_DISSIPATION);
      blit(velocity.write);
      velocity.swap();

      if (!ext.supportLinearFiltering)
        gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
      gl.uniform1f(advectionProgram.uniforms.dissipation, config.DENSITY_DISSIPATION);
      blit(dye.write);
      dye.swap();
    }

    function render(target: any) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.BLEND);
      drawDisplay(target);
    }

    function drawDisplay(target: any) {
      const width = target == null ? gl.drawingBufferWidth : target.width;
      const height = target == null ? gl.drawingBufferHeight : target.height;
      displayMaterial.bind();
      if (config.SHADING) gl.uniform2f(displayMaterial.uniforms.texelSize, 1.0 / width, 1.0 / height);
      gl.uniform1i(displayMaterial.uniforms.uTexture, dye.read.attach(0));
      blit(target);
    }

    function splatPointer(pointer: Pointer) {
      const dx = pointer.deltaX * config.SPLAT_FORCE;
      const dy = pointer.deltaY * config.SPLAT_FORCE;
      splat(pointer.texcoordX, pointer.texcoordY, dx, dy, pointer.color);
    }

    function clickSplat(pointer: Pointer) {
      const c = generateColor();
      c.r *= 10.0;
      c.g *= 10.0;
      c.b *= 10.0;
      const dx = 10 * (Math.random() - 0.5);
      const dy = 30 * (Math.random() - 0.5);
      splat(pointer.texcoordX, pointer.texcoordY, dx, dy, c);
    }

    function splat(x: number, y: number, dx: number, dy: number, color: RGB) {
      splatProgram.bind();
      gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
      gl.uniform1f(splatProgram.uniforms.aspectRatio, canvas.width / canvas.height);
      gl.uniform2f(splatProgram.uniforms.point, x, y);
      gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0.0);
      gl.uniform1f(splatProgram.uniforms.radius, correctRadius(config.SPLAT_RADIUS / 100.0));
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
      gl.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
      blit(dye.write);
      dye.swap();
    }

    function correctRadius(radius: number) {
      const aspectRatio = canvas.width / canvas.height;
      if (aspectRatio > 1) radius *= aspectRatio;
      return radius;
    }

    function updatePointerDownData(pointer: Pointer, id: number, posX: number, posY: number) {
      pointer.id = id;
      pointer.down = true;
      pointer.moved = false;
      pointer.texcoordX = posX / canvas.width;
      pointer.texcoordY = 1.0 - posY / canvas.height;
      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.deltaX = 0;
      pointer.deltaY = 0;
      pointer.color = generateColor();
    }

    function updatePointerMoveData(pointer: Pointer, posX: number, posY: number, color: RGB) {
      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.texcoordX = posX / canvas.width;
      pointer.texcoordY = 1.0 - posY / canvas.height;
      pointer.deltaX = correctDeltaX(pointer.texcoordX - pointer.prevTexcoordX);
      pointer.deltaY = correctDeltaY(pointer.texcoordY - pointer.prevTexcoordY);
      pointer.moved = Math.abs(pointer.deltaX) > 0 || Math.abs(pointer.deltaY) > 0;
      pointer.color = color;
    }

    function updatePointerUpData(pointer: Pointer) {
      pointer.down = false;
    }

    function correctDeltaX(delta: number) {
      const aspectRatio = canvas.width / canvas.height;
      if (aspectRatio < 1) delta *= aspectRatio;
      return delta;
    }

    function correctDeltaY(delta: number) {
      const aspectRatio = canvas.width / canvas.height;
      if (aspectRatio > 1) delta /= aspectRatio;
      return delta;
    }

    function hexToRGB(hex: string, boost: number): RGB {
      let val = hex.replace('#', '');
      if (val.length === 3) val = val[0] + val[0] + val[1] + val[1] + val[2] + val[2];
      const r = parseInt(val.slice(0, 2), 16) / 255;
      const g = parseInt(val.slice(2, 4), 16) / 255;
      const b = parseInt(val.slice(4, 6), 16) / 255;
      return { r: r * boost, g: g * boost, b: b * boost };
    }

    function generateColor(): RGB {
      // ① 色板模式（新增）：在**相邻两色**之间随机插值 —— 色相连续过渡，避免出现
      //    「只有 N 种离散颜色」的机械感；再叠一层亮度抖动让笔触有深浅层次。
      //    ⚠️ 亮度抖动必须是**三通道同比例**：只改深浅、不动色相，否则会发灰变脏。
      //    ⚠️ 取 `index` 与 `index + 1` 而**不做首尾环绕**：色板是线性色相坡，
      //    末色→首色这一跨会经过低饱和的中间色（雾蓝→暖驼会发灰）。
      if (config.PALETTE.length > 1) {
        const last = config.PALETTE.length - 1;
        const index = Math.floor(Math.random() * last);
        const from = hexToRGB(config.PALETTE[index], 1);
        const to = hexToRGB(config.PALETTE[index + 1], 1);
        const mix = Math.random();
        const scale = config.COLOR_BOOST * (0.86 + Math.random() * 0.28);
        return {
          r: (from.r + (to.r - from.r) * mix) * scale,
          g: (from.g + (to.g - from.g) * mix) * scale,
          b: (from.b + (to.b - from.b) * mix) * scale,
        };
      }
      // ② 单色模式（原版行为）
      if (!config.RAINBOW_MODE) {
        return hexToRGB(config.COLOR, config.COLOR_BOOST);
      }
      // ③ 彩虹模式（原版行为，满饱和霓虹，浅色底上慎用）
      const c = HSVtoRGB(Math.random(), 1.0, 1.0);
      c.r *= config.COLOR_BOOST;
      c.g *= config.COLOR_BOOST;
      c.b *= config.COLOR_BOOST;
      return c;
    }

    function HSVtoRGB(h: number, s: number, v: number): RGB {
      let r = 0;
      let g = 0;
      let b = 0;
      const i = Math.floor(h * 6);
      const f = h * 6 - i;
      const p = v * (1 - s);
      const q = v * (1 - f * s);
      const t = v * (1 - (1 - f) * s);
      switch (i % 6) {
        case 0:
          r = v;
          g = t;
          b = p;
          break;
        case 1:
          r = q;
          g = v;
          b = p;
          break;
        case 2:
          r = p;
          g = v;
          b = t;
          break;
        case 3:
          r = p;
          g = q;
          b = v;
          break;
        case 4:
          r = t;
          g = p;
          b = v;
          break;
        case 5:
          r = v;
          g = p;
          b = q;
          break;
        default:
          break;
      }
      return { r, g, b };
    }

    function wrap(value: number, min: number, max: number) {
      const range = max - min;
      if (range === 0) return min;
      return ((value - min) % range) + min;
    }

    function getResolution(resolution: number) {
      let aspectRatio = gl.drawingBufferWidth / gl.drawingBufferHeight;
      if (aspectRatio < 1) aspectRatio = 1.0 / aspectRatio;
      const min = Math.round(resolution);
      const max = Math.round(resolution * aspectRatio);
      if (gl.drawingBufferWidth > gl.drawingBufferHeight) return { width: max, height: min };
      return { width: min, height: max };
    }

    function scaleByPixelRatio(input: number) {
      const pixelRatio = window.devicePixelRatio || 1;
      return Math.floor(input * pixelRatio);
    }

    function hashCode(s: string) {
      if (s.length === 0) return 0;
      let hash = 0;
      for (let i = 0; i < s.length; i++) {
        hash = (hash << 5) - hash + s.charCodeAt(i);
        hash |= 0;
      }
      return hash;
    }

    function handleMouseDown(e: MouseEvent) {
      const pointer = pointers[0];
      const posX = scaleByPixelRatio(e.clientX);
      const posY = scaleByPixelRatio(e.clientY);
      updatePointerDownData(pointer, -1, posX, posY);
      clickSplat(pointer);
    }

    let firstMouseMoveHandled = false;
    function handleMouseMove(e: MouseEvent) {
      const pointer = pointers[0];
      const posX = scaleByPixelRatio(e.clientX);
      const posY = scaleByPixelRatio(e.clientY);
      if (!firstMouseMoveHandled) {
        const c = generateColor();
        updatePointerMoveData(pointer, posX, posY, c);
        firstMouseMoveHandled = true;
      } else {
        updatePointerMoveData(pointer, posX, posY, pointer.color);
      }
    }

    function handleTouchStart(e: TouchEvent) {
      const touches = e.targetTouches;
      const pointer = pointers[0];
      for (let i = 0; i < touches.length; i++) {
        const posX = scaleByPixelRatio(touches[i].clientX);
        const posY = scaleByPixelRatio(touches[i].clientY);
        updatePointerDownData(pointer, touches[i].identifier, posX, posY);
      }
    }

    function handleTouchMove(e: TouchEvent) {
      const touches = e.targetTouches;
      const pointer = pointers[0];
      for (let i = 0; i < touches.length; i++) {
        const posX = scaleByPixelRatio(touches[i].clientX);
        const posY = scaleByPixelRatio(touches[i].clientY);
        updatePointerMoveData(pointer, posX, posY, pointer.color);
      }
    }

    function handleTouchEnd(e: TouchEvent) {
      const touches = e.changedTouches;
      const pointer = pointers[0];
      for (let i = 0; i < touches.length; i++) {
        updatePointerUpData(pointer);
      }
    }

    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchmove', handleTouchMove, false);
    window.addEventListener('touchend', handleTouchEnd);

    updateFrame();

    return () => {
      isActive = false;

      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }

      window.removeEventListener('pointermove', markActive);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('touchstart', markActive);
      window.removeEventListener('scroll', markScroll);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [enabled, color, rainbowMode, intensity, colorBoost, paletteKey]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        // ⚠️ 0 而不是 1（也不是负值）：见文件顶部第 8 条。
        // 与各 section 同层、靠文档顺序垫在它们下面 → 墨迹只染背景，不会连卡片和正文一起加深。
        zIndex: 0,
        pointerEvents: 'none',
        width: '100%',
        height: '100%',
        opacity,
        mixBlendMode: 'multiply',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100vw',
          height: '100vh',
          display: 'block',
        }}
      />
    </div>
  );
}

export default SplashCursor;
