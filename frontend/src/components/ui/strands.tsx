/* eslint-disable @typescript-eslint/no-explicit-any */
import { Renderer, Program, Mesh, Color, Triangle, RenderTarget } from 'ogl';
import { useEffect, useRef, type CSSProperties } from 'react';

import './strands.css';

/**
 * Strands —— 流动的光带（改编自 React Bits 的 `Strands`，基于 `ogl`）。
 *
 * 若干条发光曲线在画面里起伏游动，颜色沿曲线循环。适合作为「情绪高潮」段落的
 * 背景氛围层。
 *
 * ## 相对原版的刻意改动（改前先读）
 *
 * 1. **reduced-motion 静态化**：`prefers-reduced-motion: reduce` 时只渲染**一帧**
 *    就停住，不再进入 `requestAnimationFrame` 循环 —— 不是「变慢」，是彻底静止。
 * 2. **离屏自动暂停**：用 `IntersectionObserver` 监听容器可见性，滚出视口即
 *    取消 RAF，滚回来再恢复。这一层通常位于页面深处，不暂停会白白烧 GPU。
 * 3. **色板由调用方传入**：不写死原版的彩虹默认值，颜色从项目 token 取值。
 * 4. **TS 化**：`ogl` 自带类型，但对 `gl` / uniforms 的强类型约束在 shader 编排里
 *    只会增加噪声，故对 GL 交互层做文件级 `no-explicit-any` 豁免（同 splash-cursor）。
 */

const RENDER_SCALE = 0.6;
const MAX_STRANDS = 12;
const MAX_COLORS = 8;

const VERT = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform int uStrandCount;
uniform float uSpeed;
uniform float uAmplitude;
uniform float uWaviness;
uniform float uThickness;
uniform float uGlow;
uniform float uTaper;
uniform float uSpread;
uniform float uHueShift;
uniform float uIntensity;
uniform float uOpacity;
uniform float uScale;
uniform float uSaturation;

out vec4 fragColor;

const float PI = 3.14159265;

vec3 spectrum(float t) {
  return 0.5 + 0.5 * cos(2.0 * PI * (t + vec3(0.00, 0.33, 0.67)));
}

vec3 samplePalette(float t) {
  t = fract(t);
  float scaled = t * float(uColorCount);
  int idx = int(floor(scaled));
  float blend = fract(scaled);
  int nextIdx = idx + 1;
  if (nextIdx >= uColorCount) nextIdx = 0;
  return mix(uColors[idx], uColors[nextIdx], blend);
}

vec3 strandColor(float t) {
  if (uColorCount > 0) return samplePalette(t);
  return spectrum(t);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  uv /= max(uScale, 0.0001);

  float e = 0.06 + uIntensity * 0.94;
  float env = pow(max(cos(uv.x * PI * 1.3), 0.0), uTaper);

  vec3 col = vec3(0.0);

  for (int i = 0; i < ${MAX_STRANDS}; i++) {
    if (i >= uStrandCount) break;

    float fi = float(i);
    float ph = fi * 1.7 * uSpread;
    float freq = (2.0 + fi * 0.35) * uWaviness;
    float spd = 1.4 + fi * 1.2;

    float tt = uTime * uSpeed;
    float w = sin(uv.x * freq + tt * spd + ph) * 0.60
            + sin(uv.x * freq * 1.1 - tt * spd * 0.7 + ph * 1.7) * 0.40;

    float amp = (0.1 + 0.02 * e) * env * uAmplitude;
    float y = w * amp;

    float d = abs(uv.y - y);
    float thick = (0.001 + 0.05 * e) * (0.35 + env) * uThickness;
    float g = thick / (d + thick * 0.45);
    g = g * g;

    float h = fi / float(uStrandCount) + uv.x * 0.30 + uTime * 0.04 + uHueShift;
    col += strandColor(h) * g * env;
  }

  col *= 0.45 + 0.7 * e;
  col = 1.0 - exp(-col * uGlow);

  float gray = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(gray), col, uSaturation), 0.0);

  float lum = max(max(col.r, col.g), col.b);
  float alpha = clamp(lum, 0.0, 1.0) * uOpacity;

  fragColor = vec4(col * uOpacity, alpha);
}
`;

const buildPalette = (colors: string[]) => {
  const filled = colors && colors.length ? colors : ['#ffffff'];
  const padded: number[][] = [];
  for (let i = 0; i < MAX_COLORS; i++) {
    const hex = filled[i] ?? filled[filled.length - 1];
    const c = new Color(hex);
    padded.push([c.r, c.g, c.b]);
  }
  return padded;
};

export interface StrandsProps {
  colors?: string[];
  count?: number;
  speed?: number;
  amplitude?: number;
  waviness?: number;
  thickness?: number;
  glow?: number;
  taper?: number;
  spread?: number;
  hueShift?: number;
  intensity?: number;
  saturation?: number;
  opacity?: number;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}

export function Strands({
  colors = ['#7F6141', '#3F6B55', '#B8860B', '#8B3A3A'],
  count = 3,
  speed = 0.5,
  amplitude = 1,
  waviness = 1,
  thickness = 0.7,
  glow = 2.6,
  taper = 3,
  spread = 1,
  hueShift = 0,
  intensity = 0.6,
  saturation = 1.5,
  opacity = 1,
  scale = 1.5,
  className = '',
  style,
}: StrandsProps) {
  const propsRef = useRef<StrandsProps>({});
  propsRef.current = {
    colors,
    count,
    speed,
    amplitude,
    waviness,
    thickness,
    glow,
    taper,
    spread,
    hueShift,
    intensity,
    saturation,
    opacity,
    scale,
  };

  const ctnDom = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctn = ctnDom.current;
    if (!ctn) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const renderer = new Renderer({
      alpha: true,
      premultipliedAlpha: true,
      // 柔光带不需要抗锯齿，且按 0.6 倍分辨率渲染再由 CSS 放大 —— 像素量降到约 36%
      antialias: false,
      dpr: RENDER_SCALE,
    });
    const gl: any = renderer.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    (gl.canvas as HTMLCanvasElement).style.backgroundColor = 'transparent';

    const geometry: any = new Triangle(gl);
    if (geometry.attributes.uv) {
      delete geometry.attributes.uv;
    }

    const program: any = new Program(gl, {
      vertex: VERT,
      fragment: FRAG,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [ctn.offsetWidth * RENDER_SCALE, ctn.offsetHeight * RENDER_SCALE] },
        uColors: { value: buildPalette(propsRef.current.colors ?? []) },
        uColorCount: { value: Math.min((propsRef.current.colors ?? []).length, MAX_COLORS) },
        uStrandCount: { value: Math.min(propsRef.current.count ?? count, MAX_STRANDS) },
        uSpeed: { value: speed },
        uAmplitude: { value: amplitude },
        uWaviness: { value: waviness },
        uThickness: { value: thickness },
        uGlow: { value: glow },
        uTaper: { value: taper },
        uSpread: { value: spread },
        uHueShift: { value: hueShift },
        uIntensity: { value: intensity },
        uOpacity: { value: opacity },
        uScale: { value: scale },
        uSaturation: { value: saturation },
      },
    });

    const mesh: any = new Mesh(gl, { geometry, program });

    const renderTarget: any = new RenderTarget(gl, {
      width: ctn.offsetWidth,
      height: ctn.offsetHeight,
    });

    ctn.appendChild(gl.canvas as HTMLCanvasElement);

    function resize() {
      if (!ctn) return;
      const width = ctn.offsetWidth;
      const height = ctn.offsetHeight;
      renderer.setSize(width, height);
      program.uniforms.uResolution.value = [width * RENDER_SCALE, height * RENDER_SCALE];
      renderTarget.setSize(width, height);
    }
    window.addEventListener('resize', resize);
    resize();

    const applyUniforms = (time: number) => {
      const current = propsRef.current;
      const palette = current.colors ?? [];
      program.uniforms.uTime.value = time;
      program.uniforms.uColors.value = buildPalette(palette);
      program.uniforms.uColorCount.value = Math.min(palette.length, MAX_COLORS);
      program.uniforms.uStrandCount.value = Math.min(Math.max(Math.round(current.count ?? 1), 1), MAX_STRANDS);
      program.uniforms.uSpeed.value = current.speed;
      program.uniforms.uAmplitude.value = current.amplitude;
      program.uniforms.uWaviness.value = current.waviness;
      program.uniforms.uThickness.value = current.thickness;
      program.uniforms.uGlow.value = current.glow;
      program.uniforms.uTaper.value = current.taper;
      program.uniforms.uSpread.value = current.spread;
      program.uniforms.uHueShift.value = current.hueShift;
      program.uniforms.uIntensity.value = current.intensity;
      program.uniforms.uOpacity.value = current.opacity;
      program.uniforms.uScale.value = current.scale;
      program.uniforms.uSaturation.value = current.saturation;
    };

    let animateId = 0;
    let visible = true;

    const draw = (seconds: number) => {
      applyUniforms(seconds);
      renderer.render({ scene: mesh });
    };

    const update = (t: number) => {
      animateId = requestAnimationFrame(update);
      draw(t * 0.001);
    };

    if (reduce) {
      // 无障碍：reduced-motion 下只画一帧静态画面，不进 RAF 循环。
      draw(0);
    } else {
      animateId = requestAnimationFrame(update);
    }

    // 性能：滚出视口即停，滚回来再恢复。
    const io = new IntersectionObserver(
      (entries) => {
        const next = entries[0]?.isIntersecting ?? true;
        if (next === visible) return;
        visible = next;
        if (reduce) return;
        if (visible) {
          if (!animateId) animateId = requestAnimationFrame(update);
        } else if (animateId) {
          cancelAnimationFrame(animateId);
          animateId = 0;
        }
      },
      { threshold: 0 },
    );
    io.observe(ctn);

    return () => {
      if (animateId) cancelAnimationFrame(animateId);
      io.disconnect();
      window.removeEventListener('resize', resize);
      if (gl.canvas.parentNode === ctn) {
        ctn.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={ctnDom} className={`strands-container ${className}`} style={style} />;
}

export default Strands;
