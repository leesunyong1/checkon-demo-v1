import { Button } from "@/components/ui/button";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "관리자 로그인 — CheckOn" },
      {
        name: "description",
        content: "CheckOn 사업자 관리자 화면 로그인. 오늘의 예약과 AI 조율 현황을 확인하세요.",
      },
      { property: "og:title", content: "관리자 로그인 — CheckOn" },
      {
        property: "og:description",
        content: "오늘의 예약과 AI 조율 현황을 확인하세요.",
      },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-18 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link to="/">
            <Logo size="md" />
          </Link>
          <Link
            to="/"
            className="text-xs sm:text-sm font-medium text-[#6B7280] hover:text-[#111111] transition-colors"
          >
            고객용 사이트 돌아가기
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-16 sm:px-8">
        <div className="w-full max-w-sm rounded-3xl border border-[#E5E7EB] bg-white p-7 sm:p-9 shadow-sm">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            사업자 전용
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] mt-4">
            원장님, 다시 오셨네요.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
            오늘의 예약과 실시간 조율 현황을 바로 확인하세요.
          </p>

          <form
            className="mt-8 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/admin" });
            }}
          >
            <label className="block">
              <span className="text-xs font-semibold text-[#374151]">이메일 아이디</span>
              <input
                type="email"
                defaultValue="owner@checkon.kr"
                className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111111] outline-none focus:border-[#111111] focus:ring-1 focus:ring-[#111111]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#374151]">비밀번호</span>
              <input
                type="password"
                defaultValue="demo1234"
                className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111111] outline-none focus:border-[#111111] focus:ring-1 focus:ring-[#111111]"
              />
            </label>

            <div className="pt-2">
              <Button
                variant="plain"
                type="submit"
                className="h-12 w-full rounded-full bg-[#111111] text-sm font-semibold text-white transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] hover:bg-black hover:text-white shadow-sm hover:shadow-md"
              >
                관리자 페이지 로그인
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-xs leading-relaxed text-[#9CA3AF]">
            데모 체험용 화면입니다. 로그인 버튼을 누르면 즉시 관리자 페이지로 이동합니다.
          </p>
        </div>
      </main>
    </div>
  );
}
