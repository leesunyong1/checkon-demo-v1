import { useState, useRef, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sparkles,
  Send,
  RotateCcw,
  Bot,
  ExternalLink,
  ChevronRight,
  HelpCircle,
  Clock,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminChatMessage, sendAdminAssistantMessage } from "@/lib/gemini-admin-assistant-service";

const INITIAL_MESSAGES: AdminChatMessage[] = [
  {
    id: "init-1",
    role: "assistant",
    content:
      "안녕하세요, 원장님! 체크온 매장 전담 AI 비서입니다.\n\n오늘의 예약 건수, 시간순 일정, 확인이 필요한 예약, 취소 고객, 빈 시간 등 매장 운영 현황에 대해 무엇이든 편하게 물어보세요.",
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

export function AdminAIAssistant() {
  const [messages, setMessages] = useState<AdminChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isFirstRender = useRef(true);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior,
      });
    }
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    scrollToBottom();
  }, [messages, isLoading]);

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
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] shadow-2xs overflow-hidden flex flex-col">
      {/* Top Header */}
      <div className="border-b border-[#E5E7EB] dark:border-zinc-800 px-5 py-4 sm:px-6 bg-zinc-50/50 dark:bg-zinc-950/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white">
                  체크온 AI 운영 비서
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  실시간 조회 가능
                </span>
              </div>
              <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">
                메뉴를 찾지 않고 자연어로 오늘 예약, 빈 시간, 확인 필요 고객을 바로 조회하세요.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="plain"
              onClick={handleReset}
              className="h-8 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs font-medium text-[#6B7280] dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              대화 초기화
            </Button>
          </div>
        </div>
      </div>

      {/* Suggested Quick Question Chips */}
      <div className="border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/20 dark:bg-zinc-950/20 px-5 py-3 sm:px-6 overflow-x-auto">
        <div className="flex items-center gap-2">
          <span className="text-[0.6875rem] font-semibold text-[#9CA3AF] dark:text-zinc-500 shrink-0">
            추천 질문:
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {SUGGESTED_QUERIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSendMessage(q)}
                disabled={isLoading}
                className="shrink-0 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1 text-xs text-[#374151] dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-2xs"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Messages Stream */}
      <div
        ref={chatScrollRef}
        className="flex-1 space-y-4 p-5 sm:p-6 min-h-[300px] max-h-[460px] overflow-y-auto bg-zinc-50/10 dark:bg-zinc-950/10 scroll-smooth"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "assistant" ? "justify-start" : "justify-end"}`}
          >
            {m.role === "assistant" ? (
              <div className="flex items-start gap-3 max-w-[90%] sm:max-w-[80%]">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-2xl rounded-tl-xs border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-4.5 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[0.6875rem] font-bold tracking-wider text-[#10B981]">
                      CHECKON ASSISTANT
                    </span>
                    <span className="text-[0.6875rem] text-[#9CA3AF] dark:text-zinc-500 tabular-nums">
                      {m.timestamp}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#111111] dark:text-zinc-100 whitespace-pre-wrap break-keep">
                    {m.content}
                  </p>

                  {/* Related Action Link Button */}
                  {m.relatedAction && (
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <Link
                        to={m.relatedAction.link}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                      >
                        <span>{m.relatedAction.label}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-end gap-2 max-w-[85%] sm:max-w-[75%]">
                <span className="text-[0.6875rem] text-[#9CA3AF] dark:text-zinc-500 tabular-nums pb-1">
                  {m.timestamp}
                </span>
                <div className="rounded-2xl rounded-tr-xs bg-[#111111] dark:bg-emerald-600 px-4 py-3 text-sm leading-relaxed text-white shadow-2xs whitespace-pre-wrap break-keep">
                  {m.content}
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-xs border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#18181b] px-4 py-3 shadow-2xs">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  />
                  <span className="ml-2 text-xs text-[#6B7280] dark:text-zinc-400">
                    매장 현황 확인 중...
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Form at Bottom */}
      <div className="border-t border-[#E5E7EB] dark:border-zinc-800 p-4 sm:p-5 bg-white dark:bg-[#121215]">
        {errorMessage && (
          <p className="mb-2 text-xs font-medium text-rose-600 dark:text-rose-400">
            {errorMessage}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isLoading}
            placeholder="원장님, 궁금하신 매장 현황을 물어보세요 (예: 오늘 예약 몇 건이야?)"
            className="flex-1 h-12 rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 px-4 text-sm text-[#111111] dark:text-zinc-100 placeholder:text-[#9CA3AF] dark:placeholder:text-zinc-500 focus:border-[#10B981] focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-colors"
          />
          <Button
            type="submit"
            variant="plain"
            disabled={isLoading || !inputText.trim()}
            className="h-12 w-12 rounded-xl bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 hover:bg-black dark:hover:bg-emerald-400 transition-all flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer shadow-xs"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
        <p className="mt-2 text-[0.6875rem] text-[#9CA3AF] dark:text-zinc-500 text-center">
          💡 사실과 계산은 백엔드 데이터 기준이며, 예약 취소/변경 등 실제 실행은 '예약 관리'
          메뉴에서 직접 처리됩니다.
        </p>
      </div>
    </div>
  );
}
