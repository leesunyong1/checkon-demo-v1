import type { Metadata } from "next";
import { IntroView } from "@/components/home/IntroView";

export const metadata: Metadata = {
  title: "CheckOn — 1인샵을 위한 예약 업무 파트너",
  description:
    "시술에 집중하는 동안, 고객 문의부터 예약 조건 조율까지 CheckOn이 함께합니다. 1인 헤어·네일·에스테틱·PT샵을 위한 예약 파트너.",
  openGraph: {
    title: "CheckOn — 1인샵을 위한 예약 업무 파트너",
    description:
      "시술에 집중하는 동안, 고객 문의부터 예약 조건 조율까지 CheckOn이 함께합니다.",
  },
};

export default function IntroPage() {
  return <IntroView />;
}
