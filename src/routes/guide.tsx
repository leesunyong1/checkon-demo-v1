import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FaqSection } from "@/components/faq/FaqSection";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FAQ 자주 묻는 질문 — CheckOn" },
      {
        name: "description",
        content:
          "원장님의 번거로운 응대는 줄이고, 고객 응대부터 예약 관리까지 더 편리하게. CheckOn 도입 전 자주 묻는 질문 총정리.",
      },
      { property: "og:title", content: "FAQ 자주 묻는 질문 — CheckOn" },
      {
        property: "og:description",
        content:
          "원장님의 번거로운 응대는 줄이고, 고객 응대부터 예약 관리까지 더 편리하게. CheckOn 도입 전 자주 묻는 질문 총정리.",
      },
    ],
  }),
  component: Guide,
});

function Guide() {
  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors">
      <SiteHeader />
      <main className="flex-1 pt-12 sm:pt-16">
        <FaqSection isStandalonePage={true} />
      </main>
      <SiteFooter />
    </div>
  );
}
