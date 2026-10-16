import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FaqSection } from "@/components/faq/FaqSection";

export const metadata: Metadata = {
  title: "FAQ 자주 묻는 질문 — CheckOn",
  description:
    "원장님의 번거로운 응대는 줄이고, 고객 응대부터 예약 관리까지 더 편리하게. CheckOn 도입 전 자주 묻는 질문 총정리.",
  openGraph: {
    title: "FAQ 자주 묻는 질문 — CheckOn",
    description:
      "원장님의 번거로운 응대는 줄이고, 고객 응대부터 예약 관리까지 더 편리하게. CheckOn 도입 전 자주 묻는 질문 총정리.",
  },
};

export default function GuidePage() {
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
