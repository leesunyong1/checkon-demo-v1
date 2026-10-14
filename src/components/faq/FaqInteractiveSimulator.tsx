import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, User, Sparkles, ArrowRight, Check } from "lucide-react";
import { SIMULATOR_QUESTIONS } from "./faq-data";

export function FaqInteractiveSimulator() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isTyping, setIsTyping] = useState(false);

  const current = SIMULATOR_QUESTIONS[activeIdx] ?? SIMULATOR_QUESTIONS[0];

  const handleSelect = (idx: number) => {
    if (idx === activeIdx) return;
    setIsTyping(true);
    setActiveIdx(idx);
    const timer = setTimeout(() => {
      setIsTyping(false);
    }, 280);
    return () => clearTimeout(timer);
  };

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-zinc-50/70 dark:bg-zinc-900/60 p-4 sm:p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand text-brand-foreground shadow-xs">
            <Bot className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs sm:text-sm font-semibold text-foreground">
            원장님 AI 비서 실시간 시뮬레이터
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[0.6875rem] font-medium text-brand ring-1 ring-brand/20">
            <Sparkles className="h-3 w-3" />
            직접 눌러보기
          </span>
        </div>
      </div>

      {/* Clickable Question Chips */}
      <div className="mt-3.5">
        <p className="text-[0.6875rem] sm:text-xs text-subtle mb-2">
          궁금한 질문을 터치하면 AI가 어떻게 답변하는지 바로 확인할 수 있습니다:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SIMULATOR_QUESTIONS.map((q, idx) => {
            const isSelected = activeIdx === idx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? "bg-foreground text-background shadow-xs font-semibold"
                    : "bg-white dark:bg-zinc-800 text-body hover:bg-zinc-100 dark:hover:bg-zinc-700/60 border border-border"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[0.625rem] ${
                      isSelected
                        ? "bg-brand text-brand-foreground"
                        : "bg-zinc-100 dark:bg-zinc-700 text-subtle"
                    }`}
                  >
                    {isSelected ? <Check className="h-2.5 w-2.5" /> : idx + 1}
                  </span>
                  <span className="truncate">“{q.query}”</span>
                </span>
                <span
                  className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[0.625rem] ${
                    isSelected
                      ? "bg-zinc-800 text-zinc-300 dark:bg-zinc-200 dark:text-zinc-800"
                      : "bg-zinc-100 dark:bg-zinc-700 text-subtle"
                  }`}
                >
                  {q.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Simulated Chat Dialogue Preview */}
      <div className="mt-4 rounded-xl border border-border bg-white dark:bg-zinc-950 p-4 shadow-inner space-y-3">
        {/* User Question Bubble */}
        <div className="flex items-start justify-end gap-2">
          <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-foreground px-3.5 py-2 text-xs sm:text-sm text-background font-medium">
            {current.query}
          </div>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800 text-foreground text-xs">
            <User className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* AI Answer Bubble */}
        <div className="flex items-start gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground text-xs shadow-2xs">
            <Bot className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 max-w-[90%] rounded-2xl rounded-tl-xs border border-border bg-zinc-50 dark:bg-zinc-900 px-4 py-3 text-xs sm:text-sm leading-relaxed text-body">
            {isTyping ? (
              <div className="flex items-center gap-1.5 py-1 text-subtle text-xs">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand" />
                <span
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand"
                  style={{ animationDelay: "300ms" }}
                />
                <span className="ml-1 text-[0.6875rem]">예약 데이터 조회 중...</span>
              </div>
            ) : (
              <div className="whitespace-pre-line break-keep font-sans">{current.answer}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
