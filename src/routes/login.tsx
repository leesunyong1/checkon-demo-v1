import { Button } from "@/components/ui/button";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "사업자 로그인 — Call2Me" },
      {
        name: "description",
        content: "Call2Me 사업자 관리자 화면 로그인. 오늘의 예약과 AI 조율 현황을 확인하세요.",
      },
      { property: "og:title", content: "사업자 로그인 — Call2Me" },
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
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link to="/">
            <Logo />
          </Link>
          <Link to="/" className="text-sm text-subtle hover:text-foreground">
            고객용 사이트
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-16 sm:px-8">
        <div className="w-full max-w-sm">
          <p className="eyebrow">사업자</p>
          <h1 className="display-lg mt-5">원장님, 다시 오셨네요.</h1>
          <p className="mt-4 text-sm leading-[1.8] text-body">
            오늘의 예약과 조율 현황을 바로 확인하실 수 있습니다.
          </p>

          <form
            className="mt-10 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/admin" });
            }}
          >
            <label className="block">
              <span className="text-xs text-subtle">이메일</span>
              <input
                type="email"
                defaultValue="owner@call2me.kr"
                className="mt-2 h-13 min-h-[3.25rem] w-full rounded-none border-0 border-b border-input bg-background px-0 text-[0.9375rem] text-foreground outline-none focus:border-foreground"
              />
            </label>
            <label className="block">
              <span className="text-xs text-subtle">비밀번호</span>
              <input
                type="password"
                defaultValue="demo1234"
                className="mt-2 h-13 min-h-[3.25rem] w-full rounded-none border-0 border-b border-input bg-background px-0 text-[0.9375rem] text-foreground outline-none focus:border-foreground"
              />
            </label>
            <Button variant="plain"
              type="submit"
              className="h-14 w-full rounded-none bg-primary text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              로그인
            </Button>
          </form>

          <p className="mt-6 text-xs leading-[1.8] text-subtle">
            지금은 화면 구성을 보여드리는 단계입니다. 로그인을 누르면 관리자 화면으로 이동합니다.
          </p>
        </div>
      </main>
    </div>
  );
}
