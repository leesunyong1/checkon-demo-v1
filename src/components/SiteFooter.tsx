import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-14 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <nav className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-subtle">
          <Link to="/about" className="hover:text-foreground">
            서비스
          </Link>
          <Link to="/guide" className="hover:text-foreground">
            이용방법
          </Link>
          <Link to="/login" className="hover:text-foreground">
            사업자 로그인
          </Link>
        </nav>
      </div>
      <div className="pb-8 text-center text-[0.6875rem] tracking-normal text-subtle space-y-1">
        <p>Call2Me · 이선용</p>
        <p>Powered by Call2Me</p>
      </div>
    </footer>
  );
}
