"use client";

import { useCallback, useEffect, useRef } from "react";
import { ComposerPrimitive, useThread, useThreadComposer } from "@assistant-ui/react";
import { motion, AnimatePresence, useReducedMotion, type MotionProps } from "framer-motion";
import { ArrowUp, Square } from "lucide-react";
import { FRAMER_MOTION } from "@/lib/motion-config";
import { TOKENS } from "@/generated/tokens";

const MAX_HEIGHT = Number.parseFloat(TOKENS.shared["space-10"]) * 5;

const CHAR_SHOW = 200;
const CHAR_WARN = 240;

/* ---------- 复用 ShinyButton 动画参数 ---------- */

const shinyScaleSpring = {
  type: "spring" as const,
  stiffness: 200,
  damping: 15,
  mass: 1,
};

const shinyAnimation: MotionProps = {
  initial: { "--x": "100%", scale: 0.8, opacity: 0 },
  animate: { "--x": "-100%", scale: 1, opacity: 1 },
  whileTap: { scale: 0.95 },
  transition: { ...shinyScaleSpring },
};

export function GrokComposer() {
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const text = useThreadComposer((s) => s.text);
  const isEmpty = useThreadComposer((s) => s.isEmpty);
  const isRunning = useThread((s) => s.isRunning);
  const prefersReducedMotion = useReducedMotion();

  const resizeInput = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, MAX_HEIGHT);
    el.style.height = `${nextHeight}px`;
  }, []);

  useEffect(() => {
    resizeInput();
  }, [text, resizeInput]);

  const counterPhase =
    text.length <= CHAR_SHOW ? "hidden" : text.length < CHAR_WARN ? "normal" : "warn";

  const motionProps: MotionProps = prefersReducedMotion
    ? { initial: false, animate: undefined, whileTap: undefined, transition: { duration: FRAMER_MOTION.reducedMotion.duration } }
    : shinyAnimation;

  const exitProps = prefersReducedMotion
    ? undefined
    : { scale: 0.8, opacity: 0, transition: { ...shinyScaleSpring } };

  return (
    <div className="w-full">
      <ComposerPrimitive.Root className="mx-auto w-full max-w-[min(720px,var(--chat-input-max-width))]">
        <div
          className="flex w-full items-center gap-2 rounded-[var(--radius-pill)] border border-border/60 bg-[color:var(--palette-warm-surface)] px-4 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.18)]"
          style={{ minHeight: "calc(var(--interaction-button-height-md) + var(--space-5))" }}
        >
          <ComposerPrimitive.Input
            ref={inputRef}
            autoFocus
            rows={1}
            onInput={resizeInput}
            placeholder="和我聊聊你的心情..."
            className="min-h-[var(--space-2)] w-full min-w-0 flex-1 resize-none bg-transparent py-0.5 text-token-body-sm leading-relaxed text-[color:var(--text-primary)] outline-none placeholder:text-[color:var(--text-tertiary)]"
          />

          <div className="flex shrink-0 items-center gap-2">
            <span
              className="whitespace-nowrap text-token-meta transition-opacity"
              style={{
                opacity: counterPhase !== "hidden" ? 1 : 0,
                color:
                  counterPhase === "warn"
                    ? "var(--severity-mid)"
                    : "var(--text-tertiary)",
              }}
            >
              {counterPhase !== "hidden" ? `${text.length} 字` : ""}
            </span>

            <div className="relative h-9 w-9">
              <AnimatePresence>
                {isRunning ? (
                  <motion.div
                    key="cancel"
                    {...motionProps}
                    exit={exitProps}
                    className="absolute inset-0 rounded-full bg-destructive shadow-[0_2px_8px_hsl(var(--destructive)/0.3)]"
                  >
                    <span
                      className="absolute inset-0 block rounded-[inherit]"
                      style={{
                        mask: "linear-gradient(rgb(0,0,0), rgb(0,0,0)) content-box exclude, linear-gradient(rgb(0,0,0), rgb(0,0,0))",
                        WebkitMask:
                          "linear-gradient(rgb(0,0,0), rgb(0,0,0)) content-box exclude, linear-gradient(rgb(0,0,0), rgb(0,0,0))",
                        backgroundImage:
                          "linear-gradient(-75deg, hsl(var(--destructive-foreground)/8%) calc(var(--x)+20%), hsl(var(--destructive-foreground)/30%) calc(var(--x)+25%), hsl(var(--destructive-foreground)/8%) calc(var(--x)+100%))",
                      }}
                    />
                    <ComposerPrimitive.Cancel
                      className="relative z-10 flex h-full w-full items-center justify-center text-destructive-foreground"
                      aria-label="停止生成"
                    >
                      <Square size={14} />
                    </ComposerPrimitive.Cancel>
                  </motion.div>
                ) : !isEmpty ? (
                  <motion.div
                    key="send"
                    {...motionProps}
                    exit={exitProps}
                    className="absolute inset-0 rounded-full bg-primary shadow-[0_2px_8px_hsl(var(--primary)/0.25)]"
                  >
                    <span
                      className="absolute inset-0 block rounded-[inherit]"
                      style={{
                        mask: "linear-gradient(rgb(0,0,0), rgb(0,0,0)) content-box exclude, linear-gradient(rgb(0,0,0), rgb(0,0,0))",
                        WebkitMask:
                          "linear-gradient(rgb(0,0,0), rgb(0,0,0)) content-box exclude, linear-gradient(rgb(0,0,0), rgb(0,0,0))",
                        backgroundImage:
                          "linear-gradient(-75deg, hsl(var(--primary-foreground)/8%) calc(var(--x)+20%), hsl(var(--primary-foreground)/30%) calc(var(--x)+25%), hsl(var(--primary-foreground)/8%) calc(var(--x)+100%))",
                      }}
                    />
                    <ComposerPrimitive.Send
                      className="relative z-10 flex h-full w-full items-center justify-center text-primary-foreground"
                      aria-label="发送消息"
                    >
                      <ArrowUp size={18} />
                    </ComposerPrimitive.Send>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </ComposerPrimitive.Root>
    </div>
  );
}
