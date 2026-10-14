import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  MessageSquare,
  Calendar,
  CheckCircle2,
  Store,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroDemo } from "@/components/home/HeroDemo";
import { Reveal } from "@/components/home/motion";
import { IntroView } from "@/components/home/IntroView";
import { ScrollToTop } from "@/components/ScrollToTop";
import checkonHeroWide from "@/assets/checkon-hero-wide.jpg";
import {
  BenefitsSection,
  EngineSection,
  ForWhoSection,
  StepsSection,
  WorkflowSection,
} from "@/components/home/Sections";

const title = "CheckOn — 예약이 필요한 모든 순간, 체크온";
const desc =
  "고객 문의부터 예약 조건 조율까지, 사장님의 전문 파트너 CheckOn. 1인 네일·속눈썹·에스테틱샵을 위한 스마트 예약 관리.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const INTRO_SEEN_KEY = "checkon_intro_seen";

function Home() {
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    try {
      const hasSeen = localStorage.getItem(INTRO_SEEN_KEY);
      if (!hasSeen) {
        setShowIntro(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleEnter = () => {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, "true");
    } catch {
      // ignore
    }
    setShowIntro(false);
  };

  if (showIntro) {
    return <IntroView onEnter={handleEnter} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors duration-200">
      <SiteHeader />

      <main className="flex-1">
        {/* ================= 01 FULL-BLEED HERO SECTION ================= */}
        {/* The background image covers the entire hero section down to the 4-feature strip */}
        <section className="relative overflow-hidden min-h-[660px] sm:min-h-[720px] lg:min-h-[820px] flex flex-col justify-between">
          {/* Full-width edge-to-edge background image with high clarity */}
          <div className="absolute inset-0 z-0">
            <img
              src={checkonHeroWide}
              alt="CheckOn Hero Background"
              className="h-full w-full object-cover object-right lg:object-center contrast-[1.02] dark:opacity-85"
            />
            {/* Subtle left-side light/dark gradient strictly behind typography for crisp text readability */}
            <div className="absolute inset-y-0 left-0 w-full lg:w-[58%] bg-gradient-to-r from-white/95 via-white/50 to-transparent dark:from-[#09090b]/95 dark:via-[#09090b]/60 dark:to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white/60 dark:from-[#09090b]/80 to-transparent pointer-events-none" />
          </div>

          {/* Hero Main Content */}
          <div className="relative z-10 mx-auto w-full max-w-6xl flex-1 flex flex-col justify-center px-5 pt-14 pb-10 sm:px-8 sm:pt-20 sm:pb-14 lg:pt-24 lg:pb-16">
            <div className="max-w-2xl">
              {/* Left: Headline & CTAs */}
              <Reveal>
                <div className="inline-flex items-center gap-2 rounded-full border border-border dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 px-3.5 py-1 text-xs font-semibold text-subtle dark:text-zinc-400 shadow-2xs backdrop-blur-xs">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                  <span className="whitespace-nowrap">
                    AI가 대신하는{" "}
                    <strong className="font-bold text-[#111111] dark:text-zinc-100">
                      1인 매장·1인 사업자
                    </strong>{" "}
                    예약 관리
                  </span>
                </div>

                <h1 className="text-[2.15rem] sm:text-4xl md:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#111111] dark:text-white leading-[1.2] mt-5 sm:mt-6 break-keep">
                  예약이 필요한
                  <br />
                  모든 순간, 체크온
                </h1>

                <p className="mt-4 sm:mt-6 max-w-lg text-base sm:text-lg leading-[1.75] text-[#374151] dark:text-zinc-300 break-keep">
                  고객 문의부터 예약 조건 조율까지, 사장님의 전문 파트너.
                  <br className="hidden sm:inline" /> 매장 규칙에 맞게 조건 조율을 돕고 최종
                  확인까지 연결합니다.
                </p>

                <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-3.5">
                  <Link
                    to="/about"
                    className="inline-flex h-12 sm:h-13 w-full sm:w-auto items-center justify-center rounded-full bg-[#111111] dark:bg-white px-7 text-[0.9375rem] font-medium text-white dark:text-zinc-900 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 hover:text-white dark:hover:text-zinc-900 shadow-sm hover:shadow-md"
                  >
                    서비스 알아보기 <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                  <Link
                    to="/experience"
                    className="inline-flex h-12 sm:h-13 w-full sm:w-auto items-center justify-center rounded-full border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 px-7 text-[0.9375rem] font-semibold text-emerald-800 dark:text-emerald-300 backdrop-blur-xs transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-emerald-600 hover:text-white hover:border-emerald-600 shadow-2xs hover:shadow-md"
                  >
                    AI 예약 체험하기 →
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>

          {/* Right-Side Intuitive Scroll Down Animation (요청: 히어로 오른쪽 사이드에 스크롤 애니메이션) */}
          <div className="absolute right-6 sm:right-10 lg:right-14 bottom-24 sm:bottom-28 lg:bottom-32 z-20 hidden md:flex flex-col items-center">
            <button
              type="button"
              onClick={() =>
                document.getElementById("demo-section")?.scrollIntoView({ behavior: "smooth" })
              }
              aria-label="아래로 스크롤하여 둘러보기"
              className="group flex flex-col items-center gap-2 cursor-pointer select-none"
            >
              <span className="text-[0.625rem] font-bold tracking-[0.22em] [writing-mode:vertical-rl] uppercase text-zinc-500 dark:text-zinc-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                SCROLL DOWN
              </span>
              <div className="relative h-14 w-6 rounded-full border border-zinc-300/80 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md p-1 shadow-xs flex flex-col items-center group-hover:border-emerald-500 dark:group-hover:border-emerald-500 transition-colors overflow-hidden">
                <div className="h-3 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 hero-scroll-pill" />
              </div>
              <ChevronDown className="h-4 w-4 text-zinc-400 dark:text-zinc-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-all animate-bounce" />
            </button>
          </div>

          {/* ================= HERO BOTTOM 4-FEATURE STRIP ================= */}
          <div className="relative z-10 border-t border-[#E5E7EB] dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 py-5 sm:py-6 lg:py-7 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 lg:gap-8">
                {/* 1 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-zinc-800 text-[#111111] dark:text-white shadow-2xs border border-[#E5E7EB] dark:border-zinc-700">
                    <MessageSquare className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-white truncate break-keep">
                      AI 고객 응대
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] dark:text-zinc-400 truncate">
                      문의부터 예약까지
                    </p>
                  </div>
                </div>

                {/* 2 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-zinc-800 text-[#111111] dark:text-white shadow-2xs border border-[#E5E7EB] dark:border-zinc-700">
                    <Calendar className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-white truncate break-keep">
                      예약 조건 조율
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] dark:text-zinc-400 truncate">
                      메뉴 · 시간 · 가격
                    </p>
                  </div>
                </div>

                {/* 3 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-[#10B981] shadow-2xs border border-emerald-100 dark:border-emerald-800/60">
                    <ShieldCheck className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-white truncate break-keep">
                      예약 확인 링크
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] dark:text-zinc-400 truncate">
                      일정 조율 완료
                    </p>
                  </div>
                </div>

                {/* 4 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-zinc-800 text-[#111111] dark:text-white shadow-2xs border border-[#E5E7EB] dark:border-zinc-700">
                    <Store className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-white truncate break-keep">
                      사장님 전용 관리자
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] dark:text-zinc-400 truncate">
                      간단한 운영 관리
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 02 CONVERSATION TO RESERVATION (REF BOTTOM-LEFT) ================= */}
        <section
          id="demo-section"
          className="border-b border-[#E5E7EB] dark:border-zinc-800 bg-linear-to-b from-white dark:from-[#09090b] to-zinc-50/50 dark:to-zinc-950/50 py-20 sm:py-28"
        >
          <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
            {/* Left: Mobile Demo Mockup */}
            <Reveal>
              <HeroDemo />
            </Reveal>

            {/* Right: Flow & Explanation */}
            <Reveal delay={150}>
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  실시간 대화 조율
                </span>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111111] dark:text-white mt-5 leading-tight">
                  고객과의 대화로
                  <br />
                  예약이 완성됩니다.
                </h2>

                <p className="mt-6 text-base sm:text-lg leading-[1.8] text-[#4B5563] dark:text-zinc-300">
                  체크온은 고객의 문의를 이해하고 매장 규칙에 맞게 예약 조건을 조율해 예약을
                  완료까지 도와줍니다.
                </p>

                {/* 3 Step Flow matching reference */}
                <div className="mt-10 grid grid-cols-3 items-center gap-2 sm:gap-3">
                  <div className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-5 text-center shadow-2xs">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-[#111111] dark:text-white">
                      <MessageSquare className="h-5 w-5" />
                    </div>
                    <span className="mt-3 text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200">
                      문의 인입
                    </span>
                  </div>

                  <div className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-5 text-center shadow-2xs">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-[#111111] dark:text-white">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <span className="mt-3 text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200">
                      조건 조율
                    </span>
                  </div>

                  <div className="flex flex-col items-center rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/40 p-3.5 sm:p-5 text-center shadow-2xs">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-[#10B981] text-white shadow-xs">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <span className="mt-3 text-xs sm:text-sm font-semibold text-[#10B981] dark:text-emerald-400">
                      예약 완료
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Existing In-depth Sections */}
        <StepsSection />
        <WorkflowSection />
        <EngineSection />
        <BenefitsSection />
        <ForWhoSection />

        {/* Bottom CTA */}
        <section className="border-t border-border bg-zinc-50 dark:bg-[#0c0c0e]">
          <Reveal className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-36 text-center">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111] dark:text-white">
              예약 문의를
              <br />
              직접 처리하지 않아도 되도록.
            </h2>
            <p className="mx-auto mt-6 max-w-md text-base leading-[1.8] text-[#4B5563] dark:text-zinc-400 sm:text-lg break-keep">
              원장님이 시술에 집중하는 동안 CheckOn이 고객과 예약을 조율합니다.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3.5">
              <Link
                to="/login"
                className="inline-flex h-13 items-center justify-center rounded-full bg-[#111111] dark:bg-white px-8 text-[0.9375rem] font-medium text-white dark:text-zinc-900 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 shadow-sm hover:shadow-md"
              >
                <span className="whitespace-nowrap">사업자로 시작하기</span>
              </Link>
              <Link
                to="/about"
                className="inline-flex h-13 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-900 px-8 text-[0.9375rem] font-medium text-[#111111] dark:text-zinc-100 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-800 shadow-2xs hover:shadow-sm"
              >
                <span className="whitespace-nowrap">서비스 살펴보기</span>
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Floating Top Widget (우측 하단 Top 위젯) */}
      <ScrollToTop />

      <SiteFooter />
    </div>
  );
}
