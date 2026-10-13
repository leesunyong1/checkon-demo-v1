import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroDemo } from "@/components/home/HeroDemo";
import { Reveal } from "@/components/home/motion";
import { IntroView } from "@/components/home/IntroView";
import {
  AdminPreviewSection,
  BenefitsSection,
  EngineSection,
  ForWhoSection,
  HandoffSection,
  StepsSection,
  WorkflowSection,
} from "@/components/home/Sections";

const title = "Call2Me — 예약 업무를 대신하는 나만의 업무 파트너";
const desc =
  "고객 문의부터 예약 조율까지. 원장님이 시술하는 동안 Call2Me가 대신합니다. 1인 네일·속눈썹·에스테틱샵을 위한 예약 서비스.";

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
    <div className="flex min-h-screen flex-col animate-in fade-in duration-300">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl gap-16 px-5 pt-16 pb-24 sm:px-8 sm:pt-24 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10 lg:pb-32">
          <Reveal>
            <p className="eyebrow">Call2Me</p>
            <h1 className="display-xl mt-6">
              예약 업무를 대신하는
              <br />
              나만의 업무 파트너.
            </h1>
            <p className="mt-7 max-w-md text-base leading-[1.85] text-body sm:text-lg">
              고객 문의부터 예약 조율까지.
              <br />
              원장님이 시술하는 동안 Call2Me가 대신합니다.
            </p>
            <div className="mt-11 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/login"
                className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-8 text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                사업자로 시작하기
              </Link>
              <Link
                to="/about"
                className="inline-flex h-14 items-center justify-center rounded-md border border-input px-8 text-[0.9375rem] font-medium text-foreground transition-colors hover:border-foreground"
              >
                Call2Me 알아보기
              </Link>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <HeroDemo />
          </Reveal>
        </section>

        <StepsSection />
        <WorkflowSection />
        <EngineSection />
        <BenefitsSection />
        <HandoffSection />
        <AdminPreviewSection />
        <ForWhoSection />

        <section className="border-t border-border">
          <Reveal className="mx-auto max-w-6xl px-5 py-28 sm:px-8 sm:py-40">
            <h2 className="display-xl max-w-3xl">
              예약 문의를
              <br />
              직접 처리하지 않아도 되도록.
            </h2>
            <p className="mt-7 max-w-md text-base leading-[1.85] text-body sm:text-lg">
              원장님이 시술에 집중하는 동안 Call2Me가 고객과 예약을 조율합니다.
            </p>
            <div className="mt-11 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/login"
                className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-8 text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                사업자로 시작하기
              </Link>
              <Link
                to="/about"
                className="inline-flex h-14 items-center justify-center rounded-md border border-input px-8 text-[0.9375rem] font-medium text-foreground transition-colors hover:border-foreground"
              >
                서비스 살펴보기
              </Link>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
