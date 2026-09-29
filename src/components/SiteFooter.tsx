import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <p className="text-sm text-subtle">
          대답하는 AI가 아니라, 예약 업무를 끝내는 AI.
        </p>
        <Link to="/login" className="text-sm text-subtle hover:text-foreground">
          사업자 로그인
        </Link>
      </div>
    </footer>
  );
}
