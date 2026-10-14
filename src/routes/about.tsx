import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Sparkles,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Bot,
  Zap,
  MessageSquare,
  XCircle,
  Check,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "서비스 소개 — CheckOn" },
      {
        name: "description",
        content:
          "매장에만 집중하세요. 고객 문의부터 예약 조건 조율, 확정 정리까지 대신 처리하는 원장님의 1인샵 맞춤 예약 파트너 CheckOn.",
      },
      { property: "og:title", content: "서비스 소개 — CheckOn" },
      {
        property: "og:description",
        content:
          "손이 비지 않는 시술 중에도 24시간 실시간 고객 응대 및 일정 자동 조율을 지원하는 올인원 예약 파트너.",
      },
    ],
  }),
  component: AboutPage,
});

/* ---------- Data Definitions ---------- */

const PIPELINE_STEPS = [
  {
    step: "01",
    tag: "24시간 문의 대응",
    title: "고객 문의 즉시 응답 & 의도 파악",
    desc: "원장님이 시술 중이거나 휴무일에도, 고객의 메시지를 1초 만에 분석하여 시술 항목과 희망 일시를 정확히 파악합니다.",
    chatPreview: {
      user: "토요일 오후에 젤 제거하고 아트 받고 싶은데 언제 되나요?",
      ai: "안녕하세요! 원장님 시술을 돕는 CheckOn입니다. 젤 제거와 아트 시술은 약 2시간이 소요됩니다. 10월 4일 (토) 14:00 또는 17:30에 바로 예약 가능합니다.",
      badge: "소요시간 2시간 자동 계산",
    },
  },
  {
    step: "02",
    tag: "매장 규칙 자동 연산",
    title: "영업시간·버퍼·소요시간 지능형 조율",
    desc: "매장의 가격표, 시술 소요시간, 앞뒤 정리 버퍼 시간, 브레이크타임을 엔진이 실시간 대조하여 겹치지 않는 슬롯만 제안합니다.",
    chatPreview: {
      user: "17:30으로 부탁드려요! 타샵 제거도 비용 같나요?",
      ai: "타샵 젤 제거는 10,000원 추가됩니다. (총 75,000원)\n17:30 타임으로 가예약 슬롯을 확보했습니다. 성함과 연락처를 남겨주시면 정리를 도와드릴게요.",
      badge: "매장 가격 규정 자동 반영",
    },
  },
  {
    step: "03",
    tag: "최종 정리 & 원장 확인",
    title: "되묻기 없는 원클릭 예약 정리",
    desc: "복잡한 대화 내용을 일일이 되물을 필요 없이, 깔끔하게 정리된 예약 카드만 원장님께 전달되어 확인 한 번으로 완료됩니다.",
    chatPreview: {
      user: "김하늘 / 010-1234-5678 입니다!",
      ai: "감사합니다! [10/4 (토) 17:30 김하늘님 젤네일+제거] 예약 접수가 정상 완료되었습니다. 원장님 확인 알림이 전송되었습니다.",
      badge: "원장님 즉시 알림 발송",
    },
  },
];

const INDUSTRIES = [
  {
    id: "nail",
    name: "💅 네일샵",
    title: "제거 유무와 파츠 아트 시간까지 완벽 계산",
    features: [
      "자샵 제거 vs 타샵 제거 시간 차이 자동 보정 (30분 추가)",
      "단순 원톤 vs 이달의 아트 시술 소요시간 자동 분기",
      "손톱 손상도 및 연장 필요 여부 사전 체크",
    ],
    sampleSnippet: {
      q: "파츠 많이 올릴 건데 시간 오래 걸릴까요?",
      a: "파츠 시술 포함 시 기본 젤네일보다 40분이 더 소요됩니다. 여유로운 시술을 위해 15:00 타임으로 권장해 드립니다.",
    },
  },
  {
    id: "lash",
    name: "👁️ 속눈썹샵",
    title: "지난 시술 주기 파악 및 리터치 자동 적용",
    features: [
      "3주 이내 재방문 고객 '리터치 가격' 자동 인식",
      "속눈썹 펌 vs 연장 컬(C컬/JC컬) 사전 선호도 수집",
      "기존 연장 모 잔여 여부에 따른 제거 시간 자동 배정",
    ],
    sampleSnippet: {
      q: "지난번에 연장받았는데 리터치 되나요?",
      a: "김○○ 고객님, 지난 시술일로부터 18일 경과되어 리터치 혜택 적용 가능합니다. 내일 11:30 또는 16:00 가능합니다.",
    },
  },
  {
    id: "skin",
    name: "✨ 에스테틱·피부",
    title: "첫 방문 상담 시간과 관리실 버퍼 동시 배정",
    features: [
      "신규 고객 첫 방문 시 '15분 맞춤 피부 진단' 슬롯 자동 추가",
      "베드 정돈 및 위생 소독 버퍼 시간(15분) 자동 확보",
      "시술 전 복용 약물 및 피부 트러블 사전 고지 체크",
    ],
    sampleSnippet: {
      q: "처음 가보는데 어떤 케어를 받아야 할지 모르겠어요.",
      a: "첫 방문 고객님께는 전문 상담 15분이 무상 배정됩니다. 방문 시 피부 정밀 진단 후 맞춤 케어를 결정하실 수 있도록 14:00 슬롯을 확보해 드릴게요.",
    },
  },
];

const VALUES = [
  {
    icon: Zap,
    title: "놓친 문의 0건",
    desc: "손이 비지 않는 시술 중에도 1초 즉각 응답하여 다른 매장으로 이탈하는 고객을 완벽히 방어합니다.",
  },
  {
    icon: Clock,
    title: "조건까지 지능형 조율",
    desc: "제거 여부, 소요 시간, 전후 버퍼, 브레이크타임을 매장 기준대로 계산해 실제 가능한 시간만 안내합니다.",
  },
  {
    icon: CheckCircle2,
    title: "원장님 확인은 딱 1번",
    desc: "길고 지루한 대화를 다 읽을 필요 없이, 완성된 예약 요약 카드만 검토하고 승인하면 끝납니다.",
  },
  {
    icon: ShieldCheck,
    title: "임의 결정 없는 안심 설계",
    desc: "할인이나 예외 요청 등 판단이 필요한 사항은 AI가 독단적으로 결정하지 않고 원장님께 즉시 알림을 넘깁니다.",
  },
];

function AboutPage() {
  const [activePipeline, setActivePipeline] = useState(0);
  const [activeIndustry, setActiveIndustry] = useState(0);
  const [compareMode, setCompareMode] = useState<"after" | "before">("after");

  // Auto-cycle pipeline step subtly for lively feeling
  useEffect(() => {
    const timer = setInterval(() => {
      setActivePipeline((prev) => (prev + 1) % PIPELINE_STEPS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const currentPipeline = (PIPELINE_STEPS[activePipeline] ?? PIPELINE_STEPS[0])!;
  const currentIndustry = (INDUSTRIES[activeIndustry] ?? INDUSTRIES[0])!;

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-20 pb-16 sm:pt-28 sm:pb-24 border-b border-border">
          <div className="mx-auto max-w-5xl px-5 sm:px-8 text-center">
            {/* Top Badge */}
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-1.5 text-xs font-semibold text-brand ring-1 ring-emerald-500/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
              </span>
              <span>서비스 소개 · Service Architecture</span>
            </div>

            <h1 className="mt-6 text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.2] break-keep">
              매장에만 집중하세요.
              <br />
              <span className="text-brand">고객응대 및 예약 관리는 저희가</span> 책임지겠습니다.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-subtle leading-relaxed break-keep">
              CheckOn은 고객 문의 접수부터 시술 소요시간·버퍼 계산, 확정 직전 정리까지 대신 처리하는
              1인 뷰티샵의 전담 AI 예약 파트너입니다.
            </p>

            {/* Metric Floating Banner */}
            <div className="mt-10 mx-auto max-w-3xl grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-2xs hover:border-brand/40 transition-colors">
                <p className="text-xs text-subtle font-medium">첫 문의 응대 속도</p>
                <p className="mt-1 text-2xl font-bold text-foreground">0초 (즉각 대응)</p>
                <p className="mt-1 text-[0.6875rem] text-brand">시술 중에도 이탈 방지</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-2xs hover:border-brand/40 transition-colors">
                <p className="text-xs text-subtle font-medium">예약 조율 성공률</p>
                <p className="mt-2 text-2xl font-bold text-foreground">98.4%</p>
                <p className="mt-1 text-[0.6875rem] text-brand">매장 규칙 자동 매칭</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-2xs hover:border-brand/40 transition-colors">
                <p className="text-xs text-subtle font-medium">임의 할인·독단 차단</p>
                <p className="mt-2 text-2xl font-bold text-foreground">100% 안심</p>
                <p className="mt-1 text-[0.6875rem] text-brand">원장님 확인 체계</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Animated 3-Step Service Pipeline */}
        <section className="py-20 sm:py-28 border-b border-border bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Interactive Pipeline
              </p>
              <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-foreground break-keep">
                대답만 하는 챗봇이 아닙니다.
                <br />
              </h1>
              <p className="mt-3 text-sm sm:text-base text-subtle break-keep">
                단계를 클릭해 CheckOn이 어떻게 복잡한 예약 조율을 완결하는지 확인해보세요.
              </p>
            </div>

            {/* Interactive Step Switcher Tabs */}
            <div className="mt-10 grid grid-cols-3 gap-2 sm:gap-4 max-w-2xl mx-auto">
              {PIPELINE_STEPS.map((step, idx) => {
                const isActive = activePipeline === idx;
                return (
                  <button
                    key={step.step}
                    type="button"
                    onClick={() => setActivePipeline(idx)}
                    className={`group relative rounded-2xl p-3 sm:p-4 text-left transition-all duration-300 cursor-pointer border ${
                      isActive
                        ? "border-brand bg-white dark:bg-zinc-900 shadow-sm ring-2 ring-brand/10"
                        : "border-border bg-white/60 dark:bg-zinc-900/40 hover:bg-white dark:hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-xs font-mono font-bold ${isActive ? "text-brand" : "text-subtle"}`}
                      >
                        STEP {step.step}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${isActive ? "bg-brand animate-pulse" : "bg-transparent"}`}
                      />
                    </div>
                    <p
                      className={`text-xs sm:text-sm font-semibold truncate break-keep ${
                        isActive ? "text-foreground" : "text-subtle group-hover:text-foreground"
                      }`}
                    >
                      {step.tag}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Animated Interactive Pipeline Showcase Card */}
            <div className="mt-8 rounded-3xl border border-border bg-white dark:bg-[#121215] p-6 sm:p-10 shadow-xs transition-all duration-500">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Left Description */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand ring-1 ring-brand/20">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>STEP {currentPipeline.step}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-foreground leading-snug break-keep">
                    {currentPipeline.title}
                  </h3>
                  <p className="text-sm sm:text-base leading-relaxed text-body break-keep">
                    {currentPipeline.desc}
                  </p>
                  <div className="pt-2">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-brand bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {currentPipeline.chatPreview.badge}
                    </span>
                  </div>
                </div>

                {/* Right Mock Interactive Chat Console */}
                <div className="lg:col-span-7 rounded-2xl border border-border bg-zinc-50 dark:bg-zinc-900/80 p-5 sm:p-6 shadow-inner space-y-4">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="text-xs font-semibold text-foreground">
                        실시간 대화 시뮬레이션
                      </span>
                    </div>
                    <span className="text-[0.6875rem] text-subtle">CheckOn AI Booking Engine</span>
                  </div>

                  {/* Customer Msg */}
                  <div className="flex items-start justify-end gap-2.5">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-foreground px-4 py-2.5 text-xs sm:text-sm font-medium text-background leading-relaxed">
                      {currentPipeline.chatPreview.user}
                    </div>
                  </div>

                  {/* AI Msg */}
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-2xs">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 max-w-[88%] rounded-2xl rounded-tl-xs border border-border bg-white dark:bg-zinc-950 px-4 py-3 text-xs sm:text-sm text-body leading-relaxed whitespace-pre-line shadow-xs">
                      {currentPipeline.chatPreview.ai}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive Before vs After Comparison Switcher */}
        <section className="py-20 sm:py-28 border-b border-border">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Before & After
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-foreground break-keep">
                원장님의 하루는 어떻게 바뀔까요?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-subtle break-keep">
                스위치를 눌러 기존 방식과 CheckOn 도입 후의 변화를 비교해보세요.
              </p>

              {/* Mode Toggle Switch */}
              <div className="mt-6 inline-flex p-1 rounded-full border border-border bg-zinc-100 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setCompareMode("after")}
                  className={`flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold transition-all duration-300 cursor-pointer ${
                    compareMode === "after"
                      ? "bg-brand text-brand-foreground shadow-xs"
                      : "text-subtle hover:text-foreground"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  CheckOn 도입 후 (추천)
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode("before")}
                  className={`flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold transition-all duration-300 cursor-pointer ${
                    compareMode === "before"
                      ? "bg-zinc-700 text-white shadow-xs"
                      : "text-subtle hover:text-foreground"
                  }`}
                >
                  기존 수동 응대 (Before)
                </button>
              </div>
            </div>

            {/* Comparison Display Cards */}
            <div className="mt-12">
              {compareMode === "after" ? (
                <div className="rounded-3xl border-2 border-brand/50 bg-emerald-50/20 dark:bg-emerald-950/20 p-6 sm:p-10 shadow-sm animate-fade-in">
                  <div className="flex items-center gap-2 mb-6">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-brand-foreground">
                      <Check className="h-4 w-4" />
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold text-foreground">
                      CheckOn 도입 후: 시술 몰입 & 자동 조율
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      {
                        title: "손 멈출 필요 없이 100% 시술 몰입",
                        desc: "고객 시술 도중 메시지 알림이 와도 방해받지 않고 온전히 서비스에 집중할 수 있습니다.",
                      },
                      {
                        title: "지능형 소요시간·버퍼 자동 계산",
                        desc: "제거 유무, 아트 난이도, 휴게시간을 엔진이 파악해 오차 없는 슬롯만 고객에게 제시합니다.",
                      },
                      {
                        title: "심야·휴무일 문의 24시간 즉시 확정",
                        desc: "새벽이나 주말에도 쉬지 않고 문의를 받아 예약 접수까지 알아서 리드합니다.",
                      },
                      {
                        title: "원장님 확인은 딱 1번만",
                        desc: "여러 차례 되묻는 과정 없이, 완결된 예약 카드만 확인하면 스케줄에 자동 반영됩니다.",
                      },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-[#121215] p-5 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 text-brand font-bold text-sm">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{item.title}</span>
                        </div>
                        <p className="mt-2 text-xs sm:text-sm text-body leading-relaxed break-keep">
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-border bg-zinc-50 dark:bg-zinc-900/50 p-6 sm:p-10 shadow-sm animate-fade-in">
                  <div className="flex items-center gap-2 mb-6">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-300 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200">
                      <XCircle className="h-4 w-4 text-red-500" />
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold text-foreground">
                      기존 수동 응대: 반복되는 피로와 예약 이탈
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      {
                        title: "시술 중 손 씻고 답장하느라 시술 지연",
                        desc: "카톡 알림에 매번 장갑을 벗고 답장하느라 고객 응대와 시술 집중도가 모두 떨어집니다.",
                      },
                      {
                        title: "“언제 되세요?” 10번 이상 오가는 카톡",
                        desc: "고객이 원하는 시간과 매장 비어있는 시간을 맞추느라 되묻는 대화만 수십 분이 소요됩니다.",
                      },
                      {
                        title: "퇴근 후에도 업무의 연장",
                        desc: "일이 끝나도 계속해서 울리는 연락에 편히 쉴수가 없습니다.",
                      },
                      {
                        title: "매장 일도 바쁜데..",
                        desc: "중복 예약을 방지하기 위해 사장님이 직접 30분 단위로 수동 개입하여 예약 창을 닫아두어야 합니다.",
                      },

                      {
                        title: "늦은 밤 문의를 놓쳐 타 샵으로 이탈",
                        desc: "시술 끝나고 답장하면 이미 다른 매장으로 예약해버린 고객들이 많습니다.",
                      },
                      {
                        title: "수기 장부 수정으로 인한 스케줄 꼬임",
                        desc: "시술 시간과 버퍼를 일일이 머릿속으로 계산하다가 예약이 겹치거나 누락되는 사고 발생.",
                      },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-border bg-white dark:bg-[#121215] p-5 shadow-2xs opacity-80"
                      >
                        <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-bold text-sm">
                          <XCircle className="h-4 w-4" />
                          <span>{item.title}</span>
                        </div>
                        <p className="mt-2 text-xs sm:text-sm text-subtle leading-relaxed break-keep">
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Industry Specific Tailored Engine (Nail / Lash / Aesthetic) */}
        <section className="py-20 sm:py-28 border-b border-border bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Industry Tailored
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-foreground break-keep">
                1인 뷰티 매장의 특성을 깊이 이해합니다
              </h2>
              <p className="mt-3 text-sm sm:text-base text-subtle break-keep">
                네일·속눈썹·피부관리 등 각 업종별 시술 규칙을 정밀하게 연동합니다.
              </p>

              {/* Industry Tabs */}
              <div className="mt-8 flex flex-wrap justify-center gap-2">
                {INDUSTRIES.map((ind, idx) => {
                  const isSelected = activeIndustry === idx;
                  return (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => setActiveIndustry(idx)}
                      className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? "bg-foreground text-background shadow-xs"
                          : "bg-white dark:bg-zinc-900 border border-border text-subtle hover:text-foreground"
                      }`}
                    >
                      {ind.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Industry Showcase Card */}
            <div className="mt-10 rounded-3xl border border-border bg-white dark:bg-[#121215] p-6 sm:p-10 shadow-xs">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                <div className="md:col-span-6 space-y-4">
                  <span className="text-xs font-bold text-brand uppercase tracking-wider">
                    {currentIndustry.name} 솔루션
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold text-foreground break-keep">
                    {currentIndustry.title}
                  </h3>
                  <ul className="space-y-2.5 pt-2">
                    {currentIndustry.features.map((feat, fIdx) => (
                      <li
                        key={fIdx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-body"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:col-span-6 rounded-2xl border border-border bg-zinc-50 dark:bg-zinc-900 p-5 space-y-3">
                  <p className="text-xs font-semibold text-subtle flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                    업종별 실제 응대 예시
                  </p>
                  <div className="rounded-xl bg-foreground px-3.5 py-2 text-xs font-medium text-background ml-auto max-w-[85%]">
                    {currentIndustry.sampleSnippet.q}
                  </div>
                  <div className="rounded-xl border border-border bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-xs text-body leading-relaxed">
                    {currentIndustry.sampleSnippet.a}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: 4 Core Values Grid */}
        <section className="py-20 sm:py-28 border-b border-border">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">Core Values</p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-foreground break-keep">
                저희는 오직 원장님의 편의만을 고민했습니다
              </h2>
              <p className="mt-3 text-sm sm:text-base text-subtle break-keep">
                복잡한 프로그램 사용법을 배울 필요 없이, 누구나 쉽게 사용하는 단순함을 추구합니다.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {VALUES.map((val) => {
                const Icon = val.icon;
                return (
                  <div
                    key={val.title}
                    className="group rounded-3xl border border-border bg-card p-7 sm:p-8 shadow-2xs hover:border-brand/40 hover:shadow-md transition-all duration-300"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand group-hover:scale-110 transition-transform duration-300">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 text-lg sm:text-xl font-bold text-foreground break-keep">
                      {val.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-body break-keep">
                      {val.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 5: Bottom Conversion Dock */}
        <section className="py-20 sm:py-28 bg-zinc-50 dark:bg-[#0c0c0e]">
          <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20 mb-4">
              <Sparkles className="h-3 w-3" />
              <span>체험 및 시작</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-foreground break-keep">
              지금 바로 CheckOn과 함께
              <br />
              <span className="text-brand">시술에만 집중하는 일상</span>을 시작하세요.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base text-subtle leading-relaxed break-keep">
              AI가 실제로 어떻게 고객과 대화하는지 1분 만에 체험해보실 수 있습니다.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/experience"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand px-8 text-sm font-semibold text-brand-foreground shadow-xs hover:bg-emerald-600 transition-all hover:scale-[1.03] active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                AI 예약 체험하기
              </Link>
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-white dark:bg-zinc-800 px-8 text-sm font-semibold text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all hover:scale-[1.03] active:scale-[0.98]"
              >
                사업자 로그인
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
