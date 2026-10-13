import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  MessageSquare,
  Calendar,
  CheckCircle2,
  Store,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroDemo } from "@/components/home/HeroDemo";
import { Reveal } from "@/components/home/motion";
import { IntroView } from "@/components/home/IntroView";
import checkonHeroWide from "@/assets/checkon-hero-wide.jpg";
import {
  AdminPreviewSection,
  BenefitsSection,
  EngineSection,
  ForWhoSection,
  HandoffSection,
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

function Home() {
  const [showIntro, setShowIntro] = useState(true);

  if (showIntro) {
    return <IntroView onEnter={() => setShowIntro(false)} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white animate-in fade-in duration-300">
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
              className="h-full w-full object-cover object-right lg:object-center contrast-[1.02]"
            />
            {/* Subtle left-side light gradient strictly behind typography for crisp text readability */}
            <div className="absolute inset-y-0 left-0 w-full lg:w-[58%] bg-gradient-to-r from-white/90 via-white/40 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white/60 to-transparent pointer-events-none" />
          </div>

          {/* Hero Main Content */}
          <div className="relative z-10 mx-auto w-full max-w-6xl flex-1 flex flex-col justify-center px-5 pt-14 pb-10 sm:px-8 sm:pt-20 sm:pb-14 lg:pt-24 lg:pb-16">
            <div className="max-w-2xl">
              {/* Left: Headline & CTAs */}
              <Reveal>
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-white/90 px-3.5 py-1 text-xs font-semibold text-subtle shadow-2xs backdrop-blur-xs">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                  <span className="whitespace-nowrap">
                    AI가 대신하는{" "}
                    <strong className="font-bold text-[#111111]">1인 매장·1인 사업자</strong> 예약
                    관리
                  </span>
                </div>

                <h1 className="text-[2.15rem] sm:text-4xl md:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#111111] leading-[1.2] mt-5 sm:mt-6 break-keep">
                  예약이 필요한
                  <br />
                  모든 순간, 체크온
                </h1>

                <p className="mt-4 sm:mt-6 max-w-lg text-base sm:text-lg leading-[1.75] text-[#374151] break-keep">
                  고객 문의부터 예약 조건 조율까지, 사장님의 전문 파트너.
                  <br className="hidden sm:inline" /> 매장 규칙에 맞게 조건 조율을 돕고 최종
                  확인까지 연결합니다.
                </p>

                <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-3.5">
                  <Link
                    to="/about"
                    className="inline-flex h-12 sm:h-13 w-full sm:w-auto items-center justify-center rounded-full bg-[#111111] px-7 text-[0.9375rem] font-medium text-white transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black hover:text-white shadow-sm hover:shadow-md"
                  >
                    서비스 알아보기 <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                  <Link
                    to="/experience"
                    className="inline-flex h-12 sm:h-13 w-full sm:w-auto items-center justify-center rounded-full border border-emerald-600/40 bg-emerald-50 px-7 text-[0.9375rem] font-semibold text-emerald-800 backdrop-blur-xs transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-emerald-600 hover:text-white hover:border-emerald-600 shadow-2xs hover:shadow-md"
                  >
                    AI 예약 체험하기 →
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>

          {/* ================= HERO BOTTOM 4-FEATURE STRIP ================= */}
          <div className="relative z-10 border-t border-[#E5E7EB] bg-white/95 py-5 sm:py-6 lg:py-7 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 lg:gap-8">
                {/* 1 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#111111] shadow-2xs border border-[#E5E7EB]">
                    <MessageSquare className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] truncate break-keep">
                      AI 고객 응대
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] truncate">
                      문의부터 예약까지
                    </p>
                  </div>
                </div>

                {/* 2 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#111111] shadow-2xs border border-[#E5E7EB]">
                    <Calendar className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] truncate break-keep">
                      예약 조건 조율
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] truncate">
                      메뉴 · 시간 · 가격
                    </p>
                  </div>
                </div>

                {/* 3 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#10B981] shadow-2xs border border-emerald-100">
                    <ShieldCheck className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] truncate break-keep">
                      예약 확인 링크
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] truncate">
                      Smart Handoff
                    </p>
                  </div>
                </div>

                {/* 4 */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#111111] shadow-2xs border border-[#E5E7EB]">
                    <Store className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#111111] truncate break-keep">
                      사장님 전용 관리자
                    </p>
                    <p className="text-[0.6875rem] sm:text-xs text-[#6B7280] truncate">
                      간단한 운영 관리
                    </p>
                  </div>
                </div>
              </div>

              {/* Scroll indicator */}
              <div className="hidden lg:flex items-center gap-2 pl-4 text-[0.6875rem] font-medium tracking-wider text-[#9CA3AF]">
                <span>SCROLL</span>
                <div className="flex h-8 w-4 items-start justify-center rounded-full border border-[#D1D5DB] p-1">
                  <div className="h-1.5 w-1 rounded-full bg-[#111111] animate-bounce" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 02 CONVERSATION TO RESERVATION (REF BOTTOM-LEFT) ================= */}
        <section className="border-b border-[#E5E7EB] bg-linear-to-b from-white to-zinc-50/50 py-20 sm:py-28">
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

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111111] mt-5 leading-tight">
                  고객과의 대화로
                  <br />
                  예약이 완성됩니다.
                </h2>

                <p className="mt-6 text-base sm:text-lg leading-[1.8] text-[#4B5563]">
                  체크온은 고객의 문의를 이해하고 매장 규칙에 맞게 예약 조건을 조율해 예약을
                  완료까지 도와줍니다.
                </p>

                {/* 3 Step Flow matching reference */}
                <div className="mt-10 grid grid-cols-3 items-center gap-2 sm:gap-3">
                  <div className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-3.5 sm:p-5 text-center shadow-2xs">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-zinc-100 text-[#111111]">
                      <MessageSquare className="h-5 w-5" />
                    </div>
                    <span className="mt-3 text-xs sm:text-sm font-semibold text-[#111111]">
                      문의 인입
                    </span>
                  </div>

                  <div className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-3.5 sm:p-5 text-center shadow-2xs">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-zinc-100 text-[#111111]">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <span className="mt-3 text-xs sm:text-sm font-semibold text-[#111111]">
                      조건 조율
                    </span>
                  </div>

                  <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 sm:p-5 text-center shadow-2xs">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-[#10B981] text-white shadow-xs">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <span className="mt-3 text-xs sm:text-sm font-semibold text-[#10B981]">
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
        <HandoffSection />
        <AdminPreviewSection />
        <ForWhoSection />

        {/* Bottom CTA */}
        <section className="border-t border-border bg-zinc-50">
          <Reveal className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-36 text-center">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]">
              예약 문의를
              <br />
              직접 처리하지 않아도 되도록.
            </h2>
            <p className="mx-auto mt-6 max-w-md text-base leading-[1.8] text-[#4B5563] sm:text-lg break-keep">
              원장님이 시술에 집중하는 동안 CheckOn이 고객과 예약을 조율합니다.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3.5">
              <Link
                to="/login"
                className="inline-flex h-13 items-center justify-center rounded-full bg-[#111111] px-8 text-[0.9375rem] font-medium text-white transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black hover:text-white shadow-sm hover:shadow-md"
              >
                <span className="whitespace-nowrap">사업자로 시작하기</span>
              </Link>
              <Link
                to="/about"
                className="inline-flex h-13 items-center justify-center rounded-full border border-[#E5E7EB] bg-white px-8 text-[0.9375rem] font-medium text-[#111111] transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 hover:text-[#111111] hover:border-zinc-400 shadow-2xs hover:shadow-sm"
              >
                <span className="whitespace-nowrap">서비스 살펴보기</span>
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
