import type { Metadata } from "next";
import { IntroView } from "@/components/home/IntroView";

export const metadata: Metadata = {
  title: "1인샵 맞춤 예약 솔루션 소개",
  description:
    "시술에 집중하는 동안, 고객 문의부터 예약 조건 조율까지 CheckOn이 함께합니다. 1인 헤어·네일·에스테틱·바버샵을 위한 24시간 예약 파트너.",
  openGraph: {
    title: "1인샵 맞춤 예약 솔루션 소개 | 체크온 (CheckOn)",
    description: "시술에 집중하는 동안, 고객 문의부터 예약 조건 조율까지 CheckOn이 함께합니다.",
  },
};

export default function IntroPage() {
  return <IntroView />;
}
