/**
 * RotatingText —— 逐字轮换的文字替换器（React Bits 原版 1:1 移植）。
 *
 * ## 相对原版的改动（仅「让它在 TS 项目里能编译」这一类，**行为零改动**）
 *
 * 1. `.jsx` → `.tsx`，补上 props / ref 的类型。原版是纯 JS，`strict` 下必须标注。
 * 2. `motion/react` → `framer-motion`。二者是**同一个运行时**（`motion/react`
 *    的入口就是 `export * from 'framer-motion'`，已核对 `motion@12.38.0` 的
 *    `dist/es/react.mjs`），所以这不是换实现，只是统一到项目 24 个文件都在用的
 *    那个 import 路径。**动画、缓动、stagger 顺序全部逐字未改。**
 * 3. CSS 拆到同目录 `rotating-text.css`（原版本来就是独立 CSS 文件，只是改了文件名）。
 *
 * 其余一切——`Intl.Segmenter` 字素切分、`staggerFrom` 四种模式、`splitBy`
 * 四种切分、`forwardRef` 暴露的 `next/previous/jumpTo/reset`、`AnimatePresence`
 * 的 `mode`/`initial` 语义——**逐字照搬，未作任何「优化」**。
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from 'react';
import {
  AnimatePresence,
  motion,
  type HTMLMotionProps,
  type TargetAndTransition,
  type Transition,
} from 'framer-motion';

import './rotating-text.css';

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

/** 切分后的一个「组」：characters 是这一组的可动画单元，needsSpace 表示其后要补一个空格。 */
interface SplitGroup {
  characters: string[];
  needsSpace: boolean;
}

/** 通过 ref 暴露的命令式句柄（与原版 `useImperativeHandle` 一一对应）。 */
export interface RotatingTextHandle {
  next: () => void;
  previous: () => void;
  jumpTo: (index: number) => void;
  reset: () => void;
}

export interface RotatingTextProps
  extends Omit<
    HTMLMotionProps<'span'>,
    'ref' | 'children' | 'initial' | 'animate' | 'exit' | 'transition'
  > {
  /** 要轮换的文字数组。 */
  texts?: string[];
  /** 轮换间隔（毫秒）。 */
  rotationInterval?: number;
  /** 每个动画单元的初始状态。 */
  initial?: TargetAndTransition;
  /** 每个动画单元的进入状态。 */
  animate?: TargetAndTransition;
  /** 每个动画单元的退出状态。 */
  exit?: TargetAndTransition;
  /** `AnimatePresence` 的模式。 */
  animatePresenceMode?: 'wait' | 'sync' | 'popLayout';
  /** `AnimatePresence` 是否播放首次入场。 */
  animatePresenceInitial?: boolean;
  /** 每个字符之间的错峰延迟（秒）。 */
  staggerDuration?: number;
  /** 错峰起点：`first` / `last` / `center` / `random`，或指定下标数字。 */
  staggerFrom?: 'first' | 'last' | 'center' | 'random' | number;
  /** 动画过渡配置。 */
  transition?: Transition;
  /** 轮完最后一条是否回到第一条。 */
  loop?: boolean;
  /** 是否自动轮换。 */
  auto?: boolean;
  /** 切分粒度：`characters` / `words` / `lines`，或任意分隔符字符串。 */
  splitBy?: 'characters' | 'words' | 'lines' | (string & {});
  /** 切到下一条时的回调。 */
  onNext?: (index: number) => void;
  /** 主容器类名。 */
  mainClassName?: string;
  /** 每个切分组（如一个词）的容器类名。 */
  splitLevelClassName?: string;
  /** 每个动画单元（如一个字）的类名。 */
  elementLevelClassName?: string;
}

const RotatingText = forwardRef<RotatingTextHandle, RotatingTextProps>((props, ref) => {
  const {
    texts = [],
    transition = { type: 'spring', damping: 25, stiffness: 300 },
    initial = { y: '100%', opacity: 0 },
    animate = { y: 0, opacity: 1 },
    exit = { y: '-120%', opacity: 0 },
    animatePresenceMode = 'wait',
    animatePresenceInitial = false,
    rotationInterval = 2000,
    staggerDuration = 0,
    staggerFrom = 'first',
    loop = true,
    auto = true,
    splitBy = 'characters',
    onNext,
    mainClassName,
    splitLevelClassName,
    elementLevelClassName,
    ...rest
  } = props;

  const [currentTextIndex, setCurrentTextIndex] = useState(0);

  const splitIntoCharacters = (text: string) => {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
      return Array.from(segmenter.segment(text), (segment) => segment.segment);
    }
    return Array.from(text);
  };

  const elements = useMemo<SplitGroup[]>(() => {
    const currentText = texts[currentTextIndex];
    if (splitBy === 'characters') {
      const words = currentText.split(' ');
      return words.map((word, i) => ({
        characters: splitIntoCharacters(word),
        needsSpace: i !== words.length - 1,
      }));
    }
    if (splitBy === 'words') {
      return currentText.split(' ').map((word, i, arr) => ({
        characters: [word],
        needsSpace: i !== arr.length - 1,
      }));
    }
    if (splitBy === 'lines') {
      return currentText.split('\n').map((line, i, arr) => ({
        characters: [line],
        needsSpace: i !== arr.length - 1,
      }));
    }

    return currentText.split(splitBy).map((part, i, arr) => ({
      characters: [part],
      needsSpace: i !== arr.length - 1,
    }));
  }, [texts, currentTextIndex, splitBy]);

  const getStaggerDelay = useCallback(
    (index: number, totalChars: number) => {
      const total = totalChars;
      if (staggerFrom === 'first') return index * staggerDuration;
      if (staggerFrom === 'last') return (total - 1 - index) * staggerDuration;
      if (staggerFrom === 'center') {
        const center = Math.floor(total / 2);
        return Math.abs(center - index) * staggerDuration;
      }
      if (staggerFrom === 'random') {
        const randomIndex = Math.floor(Math.random() * total);
        return Math.abs(randomIndex - index) * staggerDuration;
      }
      return Math.abs(staggerFrom - index) * staggerDuration;
    },
    [staggerFrom, staggerDuration]
  );

  const handleIndexChange = useCallback(
    (newIndex: number) => {
      setCurrentTextIndex(newIndex);
      if (onNext) onNext(newIndex);
    },
    [onNext]
  );

  const next = useCallback(() => {
    const nextIndex =
      currentTextIndex === texts.length - 1
        ? loop
          ? 0
          : currentTextIndex
        : currentTextIndex + 1;
    if (nextIndex !== currentTextIndex) {
      handleIndexChange(nextIndex);
    }
  }, [currentTextIndex, texts.length, loop, handleIndexChange]);

  const previous = useCallback(() => {
    const prevIndex =
      currentTextIndex === 0
        ? loop
          ? texts.length - 1
          : currentTextIndex
        : currentTextIndex - 1;
    if (prevIndex !== currentTextIndex) {
      handleIndexChange(prevIndex);
    }
  }, [currentTextIndex, texts.length, loop, handleIndexChange]);

  const jumpTo = useCallback(
    (index: number) => {
      const validIndex = Math.max(0, Math.min(index, texts.length - 1));
      if (validIndex !== currentTextIndex) {
        handleIndexChange(validIndex);
      }
    },
    [texts.length, currentTextIndex, handleIndexChange]
  );

  const reset = useCallback(() => {
    if (currentTextIndex !== 0) {
      handleIndexChange(0);
    }
  }, [currentTextIndex, handleIndexChange]);

  useImperativeHandle(
    ref,
    () => ({
      next,
      previous,
      jumpTo,
      reset,
    }),
    [next, previous, jumpTo, reset]
  );

  useEffect(() => {
    if (!auto) return;
    const intervalId = setInterval(next, rotationInterval);
    return () => clearInterval(intervalId);
  }, [next, rotationInterval, auto]);

  return (
    <motion.span
      className={cn('text-rotate', mainClassName)}
      {...rest}
      layout
      transition={transition}
    >
      <span className="text-rotate-sr-only">{texts[currentTextIndex]}</span>
      <AnimatePresence mode={animatePresenceMode} initial={animatePresenceInitial}>
        <motion.span
          key={currentTextIndex}
          className={cn(splitBy === 'lines' ? 'text-rotate-lines' : 'text-rotate')}
          layout
          aria-hidden="true"
        >
          {elements.map((wordObj, wordIndex, array) => {
            const previousCharsCount = array
              .slice(0, wordIndex)
              .reduce((sum, word) => sum + word.characters.length, 0);
            return (
              <span
                key={wordIndex}
                className={cn('text-rotate-word', splitLevelClassName)}
              >
                {wordObj.characters.map((char, charIndex) => (
                  <motion.span
                    key={charIndex}
                    initial={initial}
                    animate={animate}
                    exit={exit}
                    transition={{
                      ...transition,
                      delay: getStaggerDelay(
                        previousCharsCount + charIndex,
                        array.reduce((sum, word) => sum + word.characters.length, 0)
                      ),
                    }}
                    className={cn('text-rotate-element', elementLevelClassName)}
                  >
                    {char}
                  </motion.span>
                ))}
                {wordObj.needsSpace && <span className="text-rotate-space"> </span>}
              </span>
            );
          })}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
});

RotatingText.displayName = 'RotatingText';
export default RotatingText;
