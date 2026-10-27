"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/lib/auth-store";
import { Store, LogOut } from "lucide-react";
import { toast } from "sonner";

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
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    toast.success("로그아웃되었습니다.");
  };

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

        <nav className="hidden items-center gap-1.5 text-[0.875rem] font-medium sm:flex">
          {links.map((l) => {
            const isActive = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`group relative px-4 py-2 rounded-xl transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] ${
                  isActive
                    ? "text-[#111111] dark:text-white font-bold bg-black/[0.04] dark:bg-white/[0.07]"
                    : "text-[#6B7280] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                }`}
              >
                <span>{l.label}</span>
                {/* Animated elongated green bar indicator */}
                {isActive ? (
                  <span
                    className="nav-active-bar pointer-events-none absolute -bottom-0.5 left-1/2 h-[3.5px] rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 shadow-[0_0_10px_rgba(16,185,129,0.7)]"
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-[2.5px] w-0 rounded-full bg-emerald-500/50 opacity-0 transition-all duration-200 ease-out group-hover:w-4 group-hover:opacity-70"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}

          <div className="ml-2 pl-3 border-l border-border/80 dark:border-zinc-800 flex items-center gap-2">
            {/* Theme Toggle Button */}
            <ThemeToggle />

            {/* 매장 등록하기 CTA Button */}
            <Link
              href={mounted && !user ? "/login?redirect=/register-shop" : "/register-shop"}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 text-[0.8125rem] font-semibold text-white shadow-xs transition-all duration-200 ease-out hover:scale-[1.04] active:scale-[0.98] hover:bg-emerald-500 hover:shadow-emerald-500/20"
            >
              <Store className="h-3.5 w-3.5" />
              <span>매장 등록하기</span>
            </Link>

            {mounted && user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/admin"
                  className="inline-flex h-9 items-center justify-center rounded-full border border-border/80 dark:border-zinc-700 bg-black/[0.04] dark:bg-white/[0.08] px-3.5 text-[0.8125rem] font-semibold text-foreground hover:bg-black/[0.08] dark:hover:bg-white/[0.12] transition-all"
                >
                  관리자 홈
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-transparent px-2.5 text-[0.8125rem] font-medium text-subtle hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
                  title="로그아웃"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>로그아웃</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center justify-center rounded-full border border-border/80 dark:border-zinc-700 bg-black/[0.04] dark:bg-white/[0.08] px-3.5 text-[0.8125rem] font-semibold text-foreground hover:bg-black/[0.08] dark:hover:bg-white/[0.12] transition-all"
              >
                사업자 로그인
              </Link>
            )}
          </div>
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
        <nav className="border-t border-border dark:border-zinc-800 bg-background/95 dark:bg-[#09090b]/95 backdrop-blur-md px-5 py-4 sm:hidden animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-border/60 dark:border-zinc-800">
            <span className="text-xs font-semibold text-subtle">화면 테마</span>
            <ThemeToggle size="sm" />
          </div>
          <div className="mt-3 space-y-1.5">
            {/* 매장 등록하기 Primary Mobile Button */}
            <Link
              href={mounted && !user ? "/login?redirect=/register-shop" : "/register-shop"}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between py-3 px-3.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm shadow-xs mb-2 transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4" />
                <span>내 매장 등록하기</span>
              </div>
              <span className="text-[0.6875rem] bg-white/20 px-2 py-0.5 rounded-full font-medium">
                무료 시작
              </span>
            </Link>

            {[
              ...links,
              mounted && user
                ? ({ href: "/admin", label: "관리자 홈" } as const)
                : ({ href: "/login", label: "사업자 로그인" } as const),
            ].map((l) => {
              const isActive = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`group relative flex items-center justify-between py-3 px-3.5 rounded-xl text-base font-medium transition-all duration-200 ease-out active:scale-[0.98] ${
                    isActive
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-semibold"
                      : "text-body dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-foreground dark:hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* Animated vertical green bar for active mobile item */}
                    {isActive ? (
                      <span className="h-5 w-1 rounded-full bg-gradient-to-b from-emerald-500 to-teal-400 shadow-[0_0_8px_#10B981] animate-in zoom-in-75 duration-300" />
                    ) : (
                      <span className="h-5 w-1 rounded-full bg-transparent transition-all group-hover:bg-emerald-500/30" />
                    )}
                    <span>{l.label}</span>
                  </div>
                  <span
                    className={`text-xs transition-transform duration-200 ${
                      isActive ? "text-emerald-500 translate-x-0.5" : "text-subtle"
                    }`}
                  >
                    →
                  </span>
                </Link>
              );
            })}

            {mounted && user && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-between py-3 px-3.5 rounded-xl text-base font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <LogOut className="h-4 w-4" />
                  <span>로그아웃</span>
                </div>
                <span className="text-xs">→</span>
              </button>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
