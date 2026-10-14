import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useAuth } from "@/lib/auth-store";
import { ChatMessage, sendBookingChatMessage } from "@/lib/gemini-booking-service";
import {
  virtualShopInfo,
  virtualMenuItems,
  virtualAddonOptions,
  BookingSummaryData,
} from "@/lib/virtual-shop-data";
import {
  Sparkles,
  Send,
  RotateCcw,
  Clock,
  CheckCircle2,
  Calendar,
  AlertCircle,
  HelpCircle,
  ShoppingBag,
  Info,
  ShieldAlert,
} from "lucide-react";

export const Route = createFileRoute("/experience")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "체크온 AI 예약 체험 — CheckOn" },
      {
        name: "description",
        content:
          "AI 직원에게 직접 예약을 요청하고, 실제 매장 일정과 조건을 조율하는 과정을 경험해 보세요.",
      },
      { property: "og:title", content: "체크온 AI 예약 체험 — CheckOn" },
      {
        property: "og:description",
        content: "AI 직원에게 직접 예약을 요청하고, 조건을 조율하는 과정을 경험해 보세요.",
      },
    ],
  }),
  component: ExperiencePage,
});

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "init-1",
    role: "assistant",
    content:
      "안녕하세요! 체크온 AI 예약 비서입니다. 가상 매장 '모모네일 신사본점'의 예약을 도와드리고 있습니다.\n\n원하시는 시술(기본 젤네일, 이달의 아트 등)과 희망하시는 날짜·시간을 편하게 말씀해 주세요. (예: 오늘 저녁에 젤네일 받고 싶은데요)",
    timestamp: "방금 전",
  },
];

const INITIAL_SUMMARY: BookingSummaryData = {
  isComplete: false,
  notes: "예약 희망 메뉴 및 시간을 조율하는 중입니다.",
};

const SUGGESTED_PROMPTS = [
  "오늘 저녁에 젤네일 받고 싶은데요.",
  "제거도 추가하면 얼마예요?",
  "7시는 안 되고 8시 이후로 가능한가요?",
  "그럼 내일로 바꿀게요.",
  "젤네일 말고 케어만 받으면 얼마나 걸려요?",
];

function ExperiencePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  // Authentication Guard: Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      navigate({
        to: "/login",
        search: { redirect: "/experience" },
      });
    }
  }, [loading, user, navigate]);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [summary, setSummary] = useState<BookingSummaryData>(INITIAL_SUMMARY);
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

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white dark:bg-[#09090b]">
        <SiteHeader />
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <span className="h-8 w-8 animate-spin rounded-full border-3 border-[#10B981] border-t-transparent" />
            <p className="text-xs text-subtle font-medium">예약 프로그램 권한 확인 중...</p>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || isLoading) return;

    if (text.length > 200) {
      setErrorMessage("입력은 최대 200자까지 가능합니다.");
      return;
    }

    setErrorMessage(null);
    setInputText("");

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      const response = await sendBookingChatMessage({
        data: {
          history: newHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          currentSummary: summary,
        },
      });

      if (response.success) {
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: response.message,
          timestamp: new Date().toLocaleTimeString("ko-KR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        if (response.summary) {
          setSummary(response.summary);
        }
      } else {
        setErrorMessage(response.message || "답변을 생성하지 못했습니다. 다시 시도해 주세요.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("네트워크 또는 서버 통신 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 100);
    }
  };

  const handleReset = () => {
    setMessages(INITIAL_MESSAGES);
    setSummary(INITIAL_SUMMARY);
    setInputText("");
    setErrorMessage(null);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FDFCFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors">
      <SiteHeader />

      <main className="flex-1 pb-16">
        {/* 상단 안내 배너 (체험 서비스 고지) */}
        <div className="border-b border-amber-200/70 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/40 px-4 py-2.5 text-center text-xs font-medium text-amber-900 dark:text-amber-200 sm:text-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <span>
              <strong>체험용 서비스 안내:</strong> 본 페이지는 체크온의 AI 예약 조율 과정을 체험하는
              공간입니다. 실제 매장에 예약이 접수되지 않으며 어떠한 결제도 발생하지 않습니다.
            </span>
          </div>
        </div>

        {/* 상단 타이틀 섹션 */}
        <section className="mx-auto max-w-6xl px-5 pt-10 pb-6 sm:px-8 sm:pt-14">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-600/20">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            AI 예약 시연
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white sm:text-4xl">
            체크온 AI 예약 체험
          </h1>
          <p className="mt-2 text-base text-[#4B5563] dark:text-zinc-300 sm:text-lg">
            AI 직원에게 직접 예약을 요청하고, 조건을 조율하는 과정을 경험해 보세요.
          </p>

          {/* 가상 매장 정보 바 */}
          <div className="mt-6 rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-4.5 shadow-2xs sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-zinc-900 dark:bg-white px-2 py-0.5 text-[0.6875rem] font-bold text-white dark:text-zinc-900">
                    가상 매장
                  </span>
                  <h2 className="text-base font-bold text-[#111111] dark:text-white sm:text-lg">
                    {virtualShopInfo.name}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#6B7280] dark:text-zinc-400 sm:text-sm">
                  {virtualShopInfo.category} · {virtualShopInfo.location}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#4B5563] dark:text-zinc-300">
                <div className="flex items-center gap-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 px-2.5 py-1.5 border border-zinc-200/80 dark:border-zinc-700">
                  <Clock className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span>
                    <strong>운영:</strong> 10:00 ~ 20:00 (마지막 접수 18:30)
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 px-2.5 py-1.5 border border-zinc-200/80 dark:border-zinc-700">
                  <Calendar className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span>
                    <strong>휴무:</strong> 매주 일요일 · 점심 13~14시
                  </span>
                </div>
              </div>
            </div>

            {/* 대표 메뉴 & 옵션 태그 요약 */}
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 dark:border-zinc-800 pt-3 text-xs">
              <span className="font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
                주요 메뉴:
              </span>
              {virtualMenuItems.map((m) => (
                <span
                  key={m.id}
                  className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-zinc-700 dark:text-zinc-300"
                >
                  {m.name} ({m.price.toLocaleString()}원)
                </span>
              ))}
              <span className="font-semibold text-zinc-500 dark:text-zinc-400 ml-2 mr-1">
                옵션:
              </span>
              {virtualAddonOptions.slice(0, 2).map((a) => (
                <span
                  key={a.id}
                  className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-zinc-700 dark:text-zinc-300"
                >
                  {a.name} (+{a.price.toLocaleString()}원)
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 메인 체험 레이아웃: 좌측 대화 인터페이스 vs 우측 실시간 예약 요약 */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 좌측 채팅 인터페이스 (7열 / 12) */}
            <div className="flex flex-col rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] shadow-2xs lg:col-span-7">
              {/* 채팅창 헤더 */}
              <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-xs shadow-2xs">
                    AI
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#111111] dark:text-white">
                        체크온 AI 예약 매니저
                      </span>
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                    </div>
                    <span className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400">
                      모모네일 일정 자동 동기화 중
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 shadow-2xs cursor-pointer"
                  title="체험 초기화"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">초기화</span>
                </button>
              </div>

              {/* 메시지 리스트 */}
              <div
                ref={chatScrollRef}
                className="flex h-[420px] flex-col space-y-4 overflow-y-auto p-4 sm:p-5 scroll-smooth"
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div className="flex items-end gap-2 max-w-[85%]">
                      {msg.role === "assistant" && (
                        <div className="mb-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 dark:bg-white text-[10px] font-bold text-white dark:text-zinc-900">
                          C
                        </div>
                      )}
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-2xs ${
                          msg.role === "user"
                            ? "bg-zinc-900 dark:bg-emerald-600 text-white rounded-br-xs"
                            : "bg-[#F4F4F5] dark:bg-zinc-800 text-[#111111] dark:text-zinc-100 rounded-bl-xs"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                    <span className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500 px-1">
                      {msg.timestamp}
                    </span>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex items-start gap-2 max-w-[85%]">
                    <div className="mb-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 dark:bg-white text-[10px] font-bold text-white dark:text-zinc-900">
                      C
                    </div>
                    <div className="rounded-2xl rounded-bl-xs bg-[#F4F4F5] dark:bg-zinc-800 px-4 py-3 text-sm text-zinc-500 dark:text-zinc-400 shadow-2xs">
                      <div className="flex items-center gap-2">
                        <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-emerald-600" />
                        <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-emerald-600 [animation-delay:0.2s]" />
                        <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-emerald-600 [animation-delay:0.4s]" />
                        <span className="ml-1 text-xs text-zinc-600 dark:text-zinc-300">
                          매장 일정 확인 및 조건 조율 중...
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 추천 질문 칩 (클릭 시 전송) */}
              <div className="border-t border-zinc-100 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-zinc-900/60 px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 mb-2">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>추천 질문을 눌러 빠르게 체험해 보세요:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSendMessage(prompt)}
                      className="rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-900 dark:hover:text-emerald-300 disabled:opacity-50 disabled:hover:scale-100 shadow-2xs cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              {/* 에러 메시지 알림 */}
              {errorMessage && (
                <div className="flex items-center gap-2 border-t border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2 text-xs text-red-700 dark:text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* 입력창 및 전송 버튼 */}
              <div className="border-t border-[#E5E7EB] dark:border-zinc-800 p-3 sm:p-4 bg-white dark:bg-[#121215] rounded-b-2xl">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="메시지를 입력하세요 (예: 오늘 5시에 젤네일 가능한가요?)"
                      maxLength={200}
                      disabled={isLoading}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 px-4 py-3 text-sm text-[#111111] dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-900 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all disabled:opacity-50"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 dark:text-zinc-500">
                      {inputText.length}/200
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || !inputText.trim()}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-900 dark:bg-emerald-600 text-white transition-all duration-200 ease-out hover:scale-[1.06] active:scale-[0.98] hover:bg-black dark:hover:bg-emerald-500 hover:text-white disabled:opacity-40 disabled:hover:scale-100 shadow-xs cursor-pointer"
                    aria-label="전송"
                  >
                    <Send className="h-4 w-4 text-white" />
                  </button>
                </form>
              </div>
            </div>

            {/* 우측 실시간 예약 요약 카드 (5열 / 12) */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="sticky top-24 rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs">
                {/* 상단 상태 뱃지 */}
                <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                    <h3 className="text-base font-bold text-[#111111] dark:text-white">
                      실시간 예약 조율 요약
                    </h3>
                  </div>

                  {summary.isComplete ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/30">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      체험 예약 조율 완료
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-500/30">
                      <Clock className="h-3.5 w-3.5 text-amber-600 animate-spin" />
                      예약 조건 조율 중
                    </span>
                  )}
                </div>

                {/* 요약 상세 필드 */}
                <div className="mt-4 space-y-3.5 text-sm">
                  {summary.customerName && (
                    <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-2">
                      <span className="text-zinc-500 dark:text-zinc-400">고객명</span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {summary.customerName}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-2">
                    <span className="text-zinc-500 dark:text-zinc-400">예약 메뉴</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {summary.menuName || (
                        <span className="text-zinc-400 dark:text-zinc-500 font-normal">
                          대화 중 확인 예정
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-2">
                    <span className="text-zinc-500 dark:text-zinc-400">추가 옵션</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {summary.addons && summary.addons.length > 0 ? (
                        summary.addons.join(", ")
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-500 font-normal">없음</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-2">
                    <span className="text-zinc-500 dark:text-zinc-400">희망 일시</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {summary.date || summary.time ? (
                        `${summary.date || ""} ${summary.time || ""}`.trim()
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-500 font-normal">
                          조율 대기 중
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-2">
                    <span className="text-zinc-500 dark:text-zinc-400">예상 소요 시간</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {summary.durationMinutes ? (
                        `약 ${summary.durationMinutes}분`
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-500 font-normal">-</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-2">
                    <span className="text-zinc-500 dark:text-zinc-400">총 예상 금액</span>
                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                      {summary.totalPrice ? (
                        `${summary.totalPrice.toLocaleString()}원`
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-500 font-normal text-sm">
                          -
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                {/* 조율 메모 */}
                {summary.notes && (
                  <div className="mt-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 p-3 text-xs text-zinc-600 dark:text-zinc-300">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-100">
                      진행 메모:{" "}
                    </span>
                    {summary.notes}
                  </div>
                )}

                {/* 기술 포인트 안내 */}
                <div className="mt-5 rounded-xl border border-zinc-200/70 dark:border-zinc-800 bg-[#FBFBFA] dark:bg-zinc-800/40 p-3.5 text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-100">
                    <Info className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>체크온 AI 예약 조율의 특징</span>
                  </div>
                  <p className="leading-relaxed">
                    단순한 챗봇과 달리, 매장의 <strong>실제 예약 현황</strong>,{" "}
                    <strong>영업시간 및 휴게시간</strong>, <strong>정확한 시술 단가</strong>를
                    실시간으로 대조하여 오차 없는 예약을 완성합니다.
                  </p>
                </div>

                {/* 다시 시작하기 버튼 */}
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 py-2.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-zinc-900 dark:hover:text-white shadow-2xs hover:shadow-sm cursor-pointer"
                  >
                    <span className="whitespace-nowrap">대화 처음부터 다시 체험하기</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
