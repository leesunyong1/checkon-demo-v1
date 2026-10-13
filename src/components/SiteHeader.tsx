import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";

const links = [
  { to: "/about", label: "서비스" },
  { to: "/guide", label: "FAQ" },
  { to: "/experience", label: "체험하기" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled || open
          ? "border-b border-border/80 bg-background/90 backdrop-blur-md shadow-xs"
          : "border-b border-transparent bg-background/80 backdrop-blur-xs"
      }`}
    >
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" onClick={() => setOpen(false)} className="flex items-center">
          <Logo size="md" />
        </Link>

        <nav className="hidden items-center gap-8 text-[0.875rem] font-medium sm:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-[#6B7280] transition-colors hover:text-[#111111]"
              activeProps={{ className: "text-[#111111] font-semibold" }}
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/login"
            className="inline-flex h-9 items-center justify-center rounded-full bg-[#111111] px-5 text-[0.8125rem] font-medium text-white shadow-xs transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black hover:text-white hover:shadow-sm"
          >
            관리자 로그인
          </Link>
        </nav>

        <Button
          variant="plain"
          type="button"
          aria-label="메뉴"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="-mr-2 flex h-11 w-11 items-center justify-center sm:hidden"
        >
          <span className="relative block h-3 w-5">
            <span
              className={`absolute left-0 h-px w-5 bg-foreground transition-transform ${
                open ? "top-1.5 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 h-px w-5 bg-foreground transition-transform ${
                open ? "top-1.5 -rotate-45" : "top-3"
              }`}
            />
          </span>
        </Button>
      </div>

      {open ? (
        <nav className="border-t border-border bg-background px-5 py-3 sm:hidden">
          {[...links, { to: "/login", label: "관리자 로그인" } as const].map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block py-3.5 text-base text-body hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
