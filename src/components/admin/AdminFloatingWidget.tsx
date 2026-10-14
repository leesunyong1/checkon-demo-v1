"use client";

import { useState, useRef, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sparkles,
  Bot,
  X,
  Send,
  RotateCcw,
  ChevronRight,
  ExternalLink,
  Calendar,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { todayReservations } from "@/lib/demo-data";
import { AdminChatMessage, sendAdminAssistantMessage } from "@/lib/gemini-admin-assistant-service";

const INITIAL_MESSAGES: AdminChatMessage[] = [
  {
    id: "init-1",
    role: "assistant",
    content:
      "안녕하세요, 원장님! 체크온 매장 전담 AI 비서입니다.\n\n오늘의 예약 현황, 시간순 일정, 확인 필요 건, 빈 시간 등 궁금하신 내용을 편하게 물어보세요.",
    timestamp: "방금 전",
  },
];

const SUGGESTED_QUERIES = [
  "오늘 예약 몇 건이야?",
  "오늘 예약 시간 순서대로 알려줘",
  "오늘 확인 필요한 건 있어?",
  "오늘 취소 고객 누구야?",
  "내일 예약 현황 보여줘",
  "오늘 예약 가능한 빈 시간 있어?",
  "마지막 예약이 몇 시야?",
  "이번 달 매출 얼마야?",
];

export function AdminFloatingWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AdminChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const widgetRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 확인 필요 예약 건수 (뱃지용)
  const pendingCount = todayReservations.filter((r) => r.status === "owner-review").length;

  // 바깥 클릭 시 닫기
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (widgetRef.current && !widgetRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // 대화창 열릴 때 포커스 및 스크롤
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
        if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
        }
      }, 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isLoading, isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || isLoading) return;

    if (text.length > 200) {
      setErrorMessage("질문은 200자 이내로 입력해 주세요.");
      return;
    }

    setErrorMessage(null);
    setInputText("");

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const userMessage: AdminChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: timeStr,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const historyPayload = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await sendAdminAssistantMessage({
        data: {
          history: historyPayload,
          question: text,
        },
      });

      const aiMessage: AdminChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: res.message,
        timestamp: timeStr,
        relatedAction: res.relatedAction,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error("Admin Assistant send error:", err);
      const fallbackAiMessage: AdminChatMessage = {
        id: `ai-err-${Date.now()}`,
        role: "assistant",
        content:
          "일시적인 통신 오류가 발생했습니다. 잠시 후 다시 질문해 주시거나 아래 추천 질문을 눌러보세요.",
        timestamp: timeStr,
      };
      setMessages((prev) => [...prev, fallbackAiMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setMessages(INITIAL_MESSAGES);
    setInputText("");
    setErrorMessage(null);
  };

  return (
    <aside
      aria-label="체크온 AI 운영 비서"
      ref={widgetRef}
      className="fixed bottom-6 right-6 z-50 font-sans"
    >
      {/* 팝오버 패널 (열렸을 때) */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="체크온 AI 운영 비서 대화창"
          className="absolute bottom-18 right-0 mb-2 w-[calc(100vw-3rem)] sm:w-[420px] h-[580px] max-h-[82vh] rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        >
          {/* Header (Indigo Gradient) */}
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-5 py-4 flex items-center justify-between shrink-0 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 p-1.5 text-white backdrop-blur-xs shadow-inner">
                <LogoMark className="h-full w-full" inverted />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold tracking-tight">체크온 AI 비서</h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[0.625rem] font-semibold text-white">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    운영 지원 중
                  </span>
                </div>
                <p className="text-[0.6875rem] text-indigo-100 mt-0.5">
                  자연어로 매장 현황을 즉시 확인하세요
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="대화 초기화"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="닫기"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Quick Suggested Queries Carousel */}
          <div className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 px-4 py-2.5 overflow-x-auto shrink-0 scrollbar-none">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              {SUGGESTED_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  disabled={isLoading}
                  className="rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 py-1 text-[0.6875rem] font-medium text-zinc-700 dark:text-zinc-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-2xs shrink-0"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Stream */}
          <div
            ref={chatScrollRef}
            className="flex-1 space-y-3.5 p-4 overflow-y-auto bg-zinc-50/20 dark:bg-zinc-950/20 scroll-smooth"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "assistant" ? "justify-start" : "justify-end"}`}
              >
                {m.role === "assistant" ? (
                  <div className="flex items-start gap-2.5 max-w-[88%]">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 p-0.5 mt-0.5 shadow-2xs">
                      <LogoMark className="h-full w-full" />
                    </div>
                    <div className="rounded-2xl rounded-tl-xs border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-3.5 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[0.625rem] font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
                          CHECKON AI
                        </span>
                        <span className="text-[0.625rem] text-zinc-400 tabular-nums">
                          {m.timestamp}
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap break-keep">
                        {m.content}
                      </p>

                      {/* Related Action Link Button */}
                      {m.relatedAction && (
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                          <Link
                            to={m.relatedAction.link}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 text-[0.6875rem] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
                          >
                            <span>{m.relatedAction.label}</span>
                            <ChevronRight className="h-3 w-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-end gap-1.5 max-w-[82%]">
                    <span className="text-[0.625rem] text-zinc-400 tabular-nums pb-0.5">
                      {m.timestamp}
                    </span>
                    <div className="rounded-2xl rounded-tr-xs bg-indigo-600 px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-2xs whitespace-pre-wrap break-keep">
                      {m.content}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 p-0.5 mt-0.5 shadow-2xs">
                    <LogoMark className="h-full w-full" />
                  </div>
                  <div className="rounded-2xl rounded-tl-xs border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3.5 py-2.5 shadow-2xs">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-indigo-600 animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-indigo-600 animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-indigo-600 animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                      <span className="ml-1.5 text-[0.6875rem] text-zinc-500">
                        매장 현황 확인 중...
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Form at Bottom */}
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 bg-white dark:bg-[#121215] shrink-0">
            {errorMessage && (
              <p className="mb-1.5 text-[0.6875rem] font-medium text-rose-600 dark:text-rose-400">
                {errorMessage}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isLoading}
                placeholder="오늘 예약 몇 건이야? 또는 빈 시간 있어?"
                className="flex-1 h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 px-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-indigo-600 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-colors"
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                className="h-10 w-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer shadow-xs active:scale-95"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Circular Action Widget Button */}
      <button
        type="button"
        aria-label="체크온 AI 비서 열기"
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl active:scale-95 transition-all duration-200 cursor-pointer group"
      >
        {isOpen ? (
          <X className="h-6 w-6 transition-transform duration-200 group-hover:rotate-90" />
        ) : (
          <LogoMark
            className="h-8 w-8 transition-transform duration-200 group-hover:scale-110 drop-shadow-sm"
            inverted
          />
        )}

        {/* 대기/확인 필요 예약 알림 숫자 뱃지 */}
        {!isOpen && pendingCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[0.6875rem] font-bold text-white shadow-xs ring-2 ring-white dark:ring-zinc-900 animate-pulse">
            {pendingCount}
          </span>
        )}
      </button>
    </aside>
  );
}
