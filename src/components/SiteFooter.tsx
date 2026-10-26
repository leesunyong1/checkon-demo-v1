"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useAuth } from "@/lib/auth-store";
import { toast } from "sonner";

export function SiteFooter() {
  const [mounted, setMounted] = useState(false);
  const { user, logout } = useAuth();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success("로그아웃되었습니다.");
  };

  return (
    <footer className="border-t border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#09090b] transition-colors">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-8">
        {/* Top row: Brand logo left, Navigation right */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex items-center">
            <Logo size="md" />
          </Link>
          <nav className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm font-medium text-[#6B7280] dark:text-zinc-400">
            <Link
              href="/about"
              className="transition-all duration-200 hover:-translate-y-0.5 hover:text-[#111111] dark:hover:text-white"
            >
              서비스
            </Link>
            <Link
              href="/guide"
              className="transition-all duration-200 hover:-translate-y-0.5 hover:text-[#111111] dark:hover:text-white"
            >
              FAQ
            </Link>
            <Link
              href="/experience"
              className="transition-all duration-200 hover:-translate-y-0.5 hover:text-[#111111] dark:hover:text-white"
            >
              체험하기
            </Link>
            <Link
              href="/beta"
              className="transition-all duration-200 hover:-translate-y-0.5 hover:text-[#111111] dark:hover:text-white font-semibold text-emerald-600 dark:text-emerald-400"
            >
              베타테스터 모집
            </Link>

            {mounted && user ? (
              <>
                <Link
                  href="/admin"
                  className="transition-all duration-200 hover:-translate-y-0.5 hover:text-[#111111] dark:hover:text-white"
                >
                  관리자 홈
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="transition-all duration-200 hover:-translate-y-0.5 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer text-left"
                >
                  로그아웃
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="transition-all duration-200 hover:-translate-y-0.5 hover:text-[#111111] dark:hover:text-white"
              >
                사업자 로그인
              </Link>
            )}
          </nav>
        </div>

        {/* Bottom row: Copyright left, 대표 이선용 우측 배치 */}
        <div className="flex flex-col gap-2 border-t border-[#F3F4F6] dark:border-zinc-800/80 pt-6 text-xs text-[#6B7280] dark:text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 CheckOn. All rights reserved.</p>
          <div className="flex items-center gap-2.5 text-xs text-[#4B5563] dark:text-zinc-400">
            <span className="font-semibold text-[#111111] dark:text-zinc-200">대표 이선용</span>
            <span className="text-[#D1D5DB] dark:text-zinc-700">·</span>
            <span>Powered by CheckOn</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
