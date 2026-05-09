"use client";

import { useCallback, useEffect, useRef } from "react";
import { ComposerPrimitive, useThread, useThreadComposer } from "@assistant-ui/react";
import { useReducedMotion } from "framer-motion";
import { ArrowUp, Square } from "lucide-react";
import { TOKENS } from "@/generated/tokens";

const MAX_HEIGHT = Number.parseFloat(TOKENS.shared["space-10"]) * 5;

const CHAR_SHOW = 200;
const CHAR_WARN = 240;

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

  const t = prefersReducedMotion ? "" : "transition-transform duration-200 ease-out";

  return (
    <div className="w-full">
      <ComposerPrimitive.Root
        className="group/composer mx-auto w-full max-w-[var(--chat-input-max-width)]"
        data-empty={isEmpty}
        data-running={isRunning}
      >
        <div
          className="flex items-center gap-2 rounded-[var(--radius-pill)] border border-border/60 bg-[color:var(--bg-elevated)] px-4 py-2"
          style={{ minHeight: "calc(var(--interaction-button-height-md) + var(--space-5))" }}
        >
          <ComposerPrimitive.Input
            ref={inputRef}
            autoFocus
            rows={1}
            onInput={resizeInput}
            placeholder="和我聊聊你的心情..."
            className="min-h-[var(--space-2)] flex-1 resize-none bg-transparent py-0.5 text-sm leading-relaxed text-[color:var(--text-primary)] outline-none placeholder:text-[color:var(--text-tertiary)]"
          />

          <div className="flex shrink-0 items-center gap-2">
            <span
              className="whitespace-nowrap text-xs transition-opacity"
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

            {/* 单圆形容器：三层叠加，CSS group-data 控制显隐 */}
            <div className={`relative h-9 w-9 rounded-full bg-primary ${t}`}>
              <ComposerPrimitive.Send
                className={`absolute inset-0 flex items-center justify-center text-primary-foreground ${t} group-data-[empty=true]/composer:scale-0 group-data-[running=true]/composer:scale-0`}
                aria-label="发送消息"
              >
                <ArrowUp size={18} />
              </ComposerPrimitive.Send>

              <ComposerPrimitive.Cancel
                className={`absolute inset-0 flex items-center justify-center text-primary-foreground ${t} group-data-[running=false]/composer:scale-0`}
                aria-label="停止生成"
              >
                <Square size={14} />
              </ComposerPrimitive.Cancel>
            </div>
          </div>
        </div>
      </ComposerPrimitive.Root>
    </div>
  );
}
