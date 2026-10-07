import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <nav className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-subtle">
          <Link to="/about" className="hover:text-foreground">서비스</Link>
          <Link to="/guide" className="hover:text-foreground">이용방법</Link>
          <Link to="/login" className="hover:text-foreground">사업자 로그인</Link>
          <Link to="/login" className="hover:text-foreground">{"\n"}</Link>
        </nav>
      </div>
      <p className="pb-8 text-center text-[0.6875rem] tracking-[0.14em] text-subtle">
        Powered by Call2Me
      </p>
    </footer>
  );
}
