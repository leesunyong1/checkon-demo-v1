import { createFileRoute, redirect } from "@tanstack/react-router";

// 가상매장 페이지 전면 폐지 -> AI 예약 체험 페이지로 전환
export const Route = createFileRoute("/$shopSlug")({
  beforeLoad: () => {
    throw redirect({ to: "/experience", statusCode: 301 });
  },
  component: () => null,
});
