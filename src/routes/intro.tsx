import { createFileRoute } from "@tanstack/react-router";
import { IntroView } from "@/components/home/IntroView";

const title = "CheckOn — 1인샵을 위한 예약 업무 파트너";
const desc =
  "시술에 집중하는 동안, 고객 문의부터 예약 조건 조율까지 CheckOn이 함께합니다. 1인 헤어·네일·에스테틱·PT샵을 위한 예약 파트너.";

export const Route = createFileRoute("/intro")({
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
  component: IntroPage,
});

function IntroPage() {
  return <IntroView />;
}
