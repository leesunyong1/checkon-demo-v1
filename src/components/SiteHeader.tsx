"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/lib/auth-store";

const links = [
  { href: "/about", label: "서비스" },
  { href: "/guide", label: "FAQ" },
  { href: "/experience", label: "체험하기" },
  { href: "/beta", label: "베타테스터 모집" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();

  useEffect(() => {
    setMounted(true);
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled || open
          ? "border-b border-border/80 dark:border-zinc-800 bg-background/90 dark:bg-[#09090b]/90 backdrop-blur-md shadow-xs"
          : "border-b border-transparent bg-background/80 dark:bg-[#09090b]/80 backdrop-blur-xs"
      }`}
    >
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" onClick={() => setOpen(false)} className="flex items-center">
          <Logo size="md" />
        </Link>

        <nav className="hidden items-center gap-7 text-[0.875rem] font-medium sm:flex">
          {links.map((l) => {
            const isActive = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`transition-colors hover:text-[#111111] dark:hover:text-white ${
                  isActive
                    ? "text-[#111111] dark:text-white font-semibold"
                    : "text-[#6B7280] dark:text-zinc-400"
                }`}
              >
                {l.label}
              </Link>
            );
          })}

          {/* Theme Toggle Button */}
          <ThemeToggle />

          {mounted && user ? (
            <Link
              href="/admin"
              className="inline-flex h-9 items-center justify-center rounded-full bg-brand px-5 text-[0.8125rem] font-medium text-brand-foreground shadow-xs transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-emerald-600 hover:shadow-sm"
            >
              관리자 홈
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-full bg-[#111111] dark:bg-white px-5 text-[0.8125rem] font-medium text-white dark:text-zinc-900 shadow-xs transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 hover:text-white dark:hover:text-zinc-900 hover:shadow-sm"
            >
              사업자 로그인
            </Link>
          )}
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
              className={`absolute left-0 top-1.5 h-px w-5 bg-foreground transition-opacity ${
                open ? "opacity-0" : "opacity-100"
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
        <nav className="border-t border-border dark:border-zinc-800 bg-background dark:bg-[#09090b] px-5 py-4 sm:hidden">
          <div className="flex items-center justify-between pb-3 border-b border-border/60 dark:border-zinc-800">
            <span className="text-xs font-semibold text-subtle">화면 테마</span>
            <ThemeToggle size="sm" />
          </div>
          {[
            ...links,
            user
              ? ({ href: "/admin", label: "관리자 홈" } as const)
              : ({ href: "/login", label: "사업자 로그인" } as const),
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block py-3.5 text-base text-body dark:text-zinc-200 hover:text-foreground dark:hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
