import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Phone,
  MoreHorizontal,
  Sparkles,
  CheckCheck,
  Send,
  Plus,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  RotateCcw,
  Play,
  Pause,
  Smile,
} from "lucide-react";
import { useInView, usePrefersReducedMotion } from "./motion";
import { LogoMark } from "@/components/Logo";

type Msg = {
  id: number;
  from: "customer" | "ai";
  text: string;
  time: string;
  read?: boolean;
};

const script: Msg[] = [
  {
    id: 1,
    from: "customer",
    text: "이번주 토요일 4시 젤네일 예약 가능할까요?",
    time: "오후 4:12",
  },
  {
    id: 2,
    from: "ai",
    text: "토요일 4시는 마감되었어요 🥲 대신 5시 30분은 바로 예약 가능합니다!",
    time: "오후 4:12",
  },
  {
    id: 3,
    from: "customer",
    text: "그럼 5시 30분에 기존 젤 제거도 같이 부탁드려요.",
    time: "오후 4:13",
  },
  {
    id: 4,
    from: "ai",
    text: "네! 타샵 제거 포함 시 약 2시간이 소요돼요. 5시 30분~7시 30분으로 예약 확정해 드릴까요?",
    time: "오후 4:13",
  },
  {
    id: 5,
    from: "customer",
    text: "네 좋아요! 그렇게 진행해 주세요.",
    time: "오후 4:14",
  },
];

const timeSlots = [
  { time: "14:00", label: "마감" },
  { time: "16:00", label: "마감" },
  { time: "17:30", label: "추천 ✨" },
  { time: "19:00", label: "20:00 마감" },
];

export function HeroDemo() {
  const [containerRef, inView] = useInView<HTMLDivElement>(0.2);
  const reduced = usePrefersReducedMotion();
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // 7 frames total:
  // 0: Msg 1 (Customer asks)
  // 1: Msg 2 (AI suggests 5:30)
  // 2: Msg 3 (Customer adds removal)
  // 3: Msg 4 (AI calculates 2h & asks confirm)
  // 4: Msg 5 (Customer confirms) + AI typing
  // 5: Alimtalk Booking Card arrives
  // 6: Booking Confirmed & Calendar synced
  const totalFrames = 7;

  useEffect(() => {
    if (reduced) {
      setFrame(6);
      return;
    }
    if (!inView || !isPlaying) return;

    const intervalTime = frame === 6 ? 4200 : frame === 4 ? 2000 : 2300;
    const timer = setTimeout(() => {
      setFrame((prev) => (prev >= totalFrames - 1 ? 0 : prev + 1));
    }, intervalTime);

    return () => clearTimeout(timer);
  }, [frame, inView, isPlaying, reduced]);

  // Auto-scroll chat to bottom smoothly when new messages appear
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: frame === 0 ? "auto" : "smooth",
      });
    }
  }, [frame]);

  // Which messages are visible
  const visibleMessages = script.slice(0, Math.min(frame + 1, 5));
  const showTyping = frame === 4;
  const showCard = frame >= 5;
  const isConfirmed = frame >= 6;
  const removalActive = frame >= 2;

  // Slot status calculation reflecting AI scheduling logic
  const getSlotStatus = (time: string) => {
    if (frame < 1) return "idle";
    if (time === "14:00") return "booked";
    if (time === "16:00") return "booked";
    if (time === "19:00" && removalActive) return "overflow";
    if (time === "17:30") return "selected";
    return "idle";
  };

  return (
    <div ref={containerRef} className="relative mx-auto w-full max-w-[400px]">
      {/* Outer Mobile Messenger Device Frame */}
      <div className="relative overflow-hidden rounded-[32px] border border-border/80 bg-card shadow-[0_20px_50px_rgba(0,0,0,0.08)] ring-1 ring-border/40 transition-shadow">
        {/* iOS-style Top Status Bar */}
        <div className="flex items-center justify-between px-6 pt-3 pb-1 text-foreground">
          <span className="text-[0.6875rem] font-semibold tracking-tight tabular-nums">09:41</span>
          {/* Dynamic Island pill */}
          <div className="h-4 w-20 rounded-full bg-foreground/10" />
          <div className="flex items-center gap-1.5 text-foreground/80">
            {/* Cellular signal */}
            <svg className="h-2.5 w-3.5 fill-current" viewBox="0 0 16 12">
              <rect x="0" y="8" width="2.5" height="4" rx="0.5" />
              <rect x="4.5" y="5.5" width="2.5" height="6.5" rx="0.5" />
              <rect x="9" y="3" width="2.5" height="9" rx="0.5" />
              <rect x="13.5" y="0" width="2.5" height="12" rx="0.5" />
            </svg>
            {/* Wifi */}
            <svg className="h-2.5 w-3 fill-current" viewBox="0 0 16 12">
              <path d="M8 9.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm-4.2-2.8a6 6 0 018.4 0 .8.8 0 001.1-1.1 7.5 7.5 0 00-10.6 0 .8.8 0 001.1 1.1zm-2.8-2.8a10 10 0 0114 0 .8.8 0 101.1-1.1 11.5 11.5 0 00-16.2 0 .8.8 0 101.1 1.1z" />
            </svg>
            {/* Battery */}
            <div className="flex items-center">
              <div className="h-2.5 w-4.5 rounded-[3px] border border-foreground/60 p-[1px]">
                <div className="h-full w-full rounded-[1.5px] bg-foreground/90" />
              </div>
              <div className="h-1 w-[1.5px] rounded-r-xs bg-foreground/60" />
            </div>
          </div>
        </div>

        {/* Messenger Chat Header */}
        <div className="border-b border-border/70 bg-card px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="이전 화면"
                className="text-subtle transition-colors hover:text-foreground"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              {/* Profile Avatar with CheckOn Live Indicator */}
              <div className="relative">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-white ring-1 ring-black/10">
                  <LogoMark className="h-5 w-5" inverted />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-[#10B981]" />
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-[0.875rem] font-semibold tracking-tight text-foreground">
                    모모네일 MOMO NAIL
                  </h3>
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-1.5 py-0.2 text-[0.625rem] font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                    체크온 연결
                  </span>
                </div>
                <p className="flex items-center gap-1 text-[0.6875rem] text-subtle">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  CheckOn 실시간 조건 조율 중
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-subtle">
              <Phone className="h-4 w-4 transition-colors hover:text-foreground" />
              <MoreHorizontal className="h-4 w-4 transition-colors hover:text-foreground" />
            </div>
          </div>
        </div>

        {/* Live Slot Availability Ribbon (메신저 상단 실시간 스케줄 현황 알림) */}
        <div className="border-b border-border/60 bg-secondary/40 px-4 py-2.5 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[0.6875rem] font-medium text-foreground">
              <Calendar className="h-3 w-3 text-brand" />토 9/27 실시간 예약 슬롯
            </span>
            <span className="text-[0.625rem] text-subtle">
              {removalActive ? "제거 포함 (2시간 필요)" : "단독 시술 (1시간)"}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {timeSlots.map(({ time, label }) => {
              const st = getSlotStatus(time);
              const isBlocked = st === "booked" || st === "overflow";
              const isSelected = st === "selected";

              return (
                <div
                  key={time}
                  className={`relative flex flex-col items-center rounded-lg border py-1.5 text-center transition-all duration-300 ${
                    isSelected
                      ? "border-brand bg-brand-soft text-foreground shadow-xs ring-1 ring-brand/30"
                      : isBlocked
                        ? "border-border/60 bg-muted/40 text-subtle/60"
                        : "border-border/80 bg-card text-body"
                  }`}
                >
                  <span
                    className={`text-[0.75rem] font-semibold tabular-nums ${
                      isBlocked ? "line-through" : ""
                    }`}
                  >
                    {time}
                  </span>
                  <span
                    className={`text-[0.5625rem] font-medium ${
                      isSelected
                        ? "font-semibold text-brand"
                        : isBlocked
                          ? "text-subtle/50"
                          : "text-subtle"
                    }`}
                  >
                    {st === "overflow" ? "마감초과" : st === "selected" ? "예약가능" : label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Messenger Chat Area */}
        <div
          ref={chatScrollRef}
          className="relative h-[340px] overflow-y-auto bg-gradient-to-b from-secondary/15 via-background to-background p-4 scroll-smooth"
        >
          {/* Date Divider Bubble */}
          <div className="my-2 flex justify-center">
            <span className="rounded-full bg-secondary px-3 py-1 text-[0.625rem] font-medium text-subtle shadow-2xs">
              2026년 9월 27일 토요일
            </span>
          </div>

          {/* Messages Stream */}
          <div className="space-y-3 pt-1">
            {visibleMessages.map((msg) => {
              const isCustomer = msg.from === "customer";

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-1.5 transition-all duration-300 ${
                    isCustomer ? "justify-end" : "justify-start"
                  }`}
                >
                  {/* Shop Avatar on Bot Message */}
                  {!isCustomer && (
                    <div className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[0.625rem] font-bold text-brand ring-1 ring-brand/20">
                      ON
                    </div>
                  )}

                  {/* Customer Sent Time & Read Receipt */}
                  {isCustomer && (
                    <div className="flex flex-col items-end pr-0.5 pb-0.5 text-[0.625rem] leading-none text-subtle">
                      <span className="font-medium text-brand">읽음</span>
                      <span className="mt-1 tabular-nums">{msg.time}</span>
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[0.8125rem] leading-[1.55] shadow-xs transition-transform duration-300 ${
                      isCustomer
                        ? "rounded-tr-xs bg-primary text-primary-foreground"
                        : "rounded-tl-xs border border-border/80 bg-card text-foreground"
                    }`}
                  >
                    {!isCustomer && (
                      <p className="mb-1 text-[0.6875rem] font-medium text-subtle">
                        모모네일 예약 전담 파트너
                      </p>
                    )}
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>

                  {/* AI Message Timestamp */}
                  {!isCustomer && (
                    <span className="pb-0.5 pl-0.5 text-[0.625rem] tabular-nums text-subtle">
                      {msg.time}
                    </span>
                  )}
                </div>
              );
            })}

            {/* AI Typing Indicator */}
            {showTyping && (
              <div className="flex items-center gap-2 pt-1 transition-opacity duration-300">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[0.625rem] font-bold text-brand ring-1 ring-brand/20">
                  ON
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-xs border border-border/80 bg-card px-3.5 py-2 text-[0.75rem] text-subtle shadow-xs">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand" />
                  </span>
                  <span className="ml-1 text-[0.6875rem]">예약 확정 및 캘린더 등록 중...</span>
                </div>
              </div>
            )}

            {/* Alimtalk-Style Reservation Confirmation Card (알림톡 예약 확정 카드) */}
            {showCard && (
              <div className="pt-2 transition-all duration-500 ease-out">
                <div className="overflow-hidden rounded-2xl border border-brand/40 bg-card shadow-md ring-1 ring-brand/20">
                  {/* Card Header (Kakao Alimtalk style) */}
                  <div className="flex items-center justify-between border-b border-border/70 bg-brand-soft/70 px-4 py-2.5">
                    <div className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-foreground">
                      <Sparkles className="h-3.5 w-3.5 text-brand" />
                      <span>[카카오 알림톡] 예약 확정 안내</span>
                    </div>
                    <span className="rounded-full bg-[#10B981] px-2 py-0.5 text-[0.5625rem] font-semibold text-white">
                      CheckOn 실시간 조율
                    </span>
                  </div>

                  {/* Card Content Body */}
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-[0.9375rem] font-bold text-foreground">
                          젤네일 + 쏙오프(제거)
                        </h4>
                        <p className="mt-0.5 text-[0.6875rem] text-subtle break-keep">
                          모모네일 신사본점 ·{" "}
                          <span className="whitespace-nowrap">1인 전담 시술</span>
                        </p>
                      </div>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-500 ${
                          isConfirmed
                            ? "bg-brand text-brand-foreground"
                            : "bg-secondary text-subtle"
                        }`}
                      >
                        <CheckCheck className="h-4 w-4" />
                      </div>
                    </div>

                    <div className="mt-3.5 space-y-2 rounded-xl border border-border/80 bg-secondary/30 p-3 text-[0.75rem]">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-subtle">
                          <Clock className="h-3.5 w-3.5" /> 예약 일시
                        </span>
                        <span className="font-semibold text-foreground tabular-nums">
                          9월 27일 (토) 17:30 ~ 19:30
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-subtle">
                          <Clock className="h-3.5 w-3.5" /> 소요 시간
                        </span>
                        <span className="text-body tabular-nums">약 2시간 소요</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-border/60 pt-2">
                        <span className="text-subtle">예상 결제 금액</span>
                        <span className="font-bold text-foreground tabular-nums">₩70,000</span>
                      </div>
                    </div>

                    {/* Sync Status Banner */}
                    <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-brand-soft py-2 text-[0.6875rem] font-medium text-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
                      <span>원장님 구글/네이버 캘린더 실시간 연동 완료</span>
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      className={`mt-3 flex h-10 w-full items-center justify-center rounded-xl text-[0.8125rem] font-medium transition-all duration-300 ${
                        isConfirmed
                          ? "bg-brand text-brand-foreground shadow-xs"
                          : "bg-primary text-primary-foreground"
                      }`}
                    >
                      {isConfirmed ? "예약이 안전하게 등록되었습니다" : "예약 상세 확인"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Messenger Bottom Input Bar */}
        <div className="border-t border-border/70 bg-card px-3.5 py-2.5">
          {/* Quick Reply Suggestion Chips */}
          <div className="mb-2 flex items-center gap-1.5 overflow-x-auto text-[0.625rem]">
            {["#예약변경", "#오시는길", "#시술가격표"].map((chip) => (
              <button
                key={chip}
                type="button"
                className="shrink-0 rounded-full border border-border/80 bg-secondary/50 px-2.5 py-1 text-subtle transition-colors hover:border-foreground/40 hover:text-foreground"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="첨부"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-subtle transition-colors hover:bg-secondary/80 hover:text-foreground"
            >
              <Plus className="h-4 w-4" />
            </button>

            <div className="flex flex-1 items-center justify-between rounded-full border border-border/80 bg-secondary/40 px-3.5 py-1.5">
              <span className="text-[0.75rem] text-subtle/80">
                {frame < 5 ? "메시지를 입력하세요..." : "예약이 완료되었습니다"}
              </span>
              <Smile className="h-4 w-4 text-subtle/70" />
            </div>

            <button
              type="button"
              aria-label="전송"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Send className="h-3.5 w-3.5 -translate-x-[0.5px] translate-y-[0.5px]" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Interactive Controls & Caption */}
      <div className="mt-3.5 flex items-center justify-between px-2 text-[0.6875rem] text-subtle">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[0.6875rem] transition-colors hover:border-foreground/40 hover:text-foreground"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? "일시정지" : "재생"}</span>
          </button>
          <button
            type="button"
            onClick={() => setFrame(0)}
            className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[0.6875rem] transition-colors hover:border-foreground/40 hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            <span>다시보기</span>
          </button>
        </div>

        {/* Step Navigation Dots */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalFrames }).map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`단계 ${i + 1}`}
              onClick={() => {
                setFrame(i);
                setIsPlaying(false);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === frame
                  ? "w-4 bg-foreground"
                  : i < frame
                    ? "w-1.5 bg-brand"
                    : "w-1.5 bg-border hover:bg-subtle"
              }`}
            />
          ))}
        </div>
      </div>

      <p className="mt-2 text-center text-[0.6875rem] text-subtle">
        카카오톡·인스타그램 DM 등 실제 메신저 고객 응대 자동화 화면 예시입니다
      </p>
    </div>
  );
}
