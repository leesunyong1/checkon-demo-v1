"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, type ReactNode } from "react";
import {
  Home,
  MessageSquare,
  Calendar,
  Settings as SettingsIcon,
  LogOut,
  ExternalLink,
  Menu,
  X,
  User as UserIcon,
  Users,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AdminFloatingWidget } from "@/components/admin/AdminFloatingWidget";
import { useAuth } from "@/lib/auth-store";

const navItems = [
  { href: "/admin", label: "홈", icon: Home, exact: true },
  { href: "/admin/conversations", label: "문의", icon: MessageSquare, exact: false },
  { href: "/admin/reservations", label: "예약", icon: Calendar, exact: false },
  { href: "/admin/customers", label: "회원 관리", icon: Users, exact: false },
  { href: "/admin/settings", label: "매장 규칙", icon: SettingsIcon, exact: false },
] as const;

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, loading, logout, isMaster } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Authentication Guard: Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const errorDesc = params.get("error_description");
        const errorCode = params.get("error_code") || params.get("error");
        if (errorDesc || errorCode) {
          router.push(
            `/login?redirect=/admin&oauth_error=${encodeURIComponent(errorDesc || errorCode || "oauth_failed")}`,
          );
          return;
        }
      }
      router.push("/login?redirect=/admin");
    }
  }, [loading, user, router]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] dark:bg-[#09090b]">
        <div className="flex flex-col items-center gap-3">
          <span className="h-8 w-8 animate-spin rounded-full border-3 border-[#10B981] border-t-transparent" />
          <p className="text-xs text-[#6B7280] dark:text-zinc-400 font-medium">
            관리자 인증 확인 중...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 flex flex-col lg:flex-row font-sans transition-colors">
      {/* Mobile Top Navbar */}
      <header className="lg:hidden sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 bg-[#111111] px-5 text-white">
        <Link href="/admin" onClick={() => setMobileOpen(false)}>
          <Logo inverted size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle size="sm" className="bg-white/10 border-white/20 text-white" />
          <button
            type="button"
            aria-label="메뉴 열기"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Left Black Sidebar (Desktop & Mobile Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#111111] text-white transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex h-20 items-center justify-between px-6 border-b border-white/10">
          <Link href="/admin" onClick={() => setMobileOpen(false)}>
            <Logo inverted size="md" />
          </Link>
          <div className="hidden lg:block">
            <ThemeToggle size="sm" className="bg-white/10 border-white/20 text-white" />
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 px-4 py-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`group relative flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ease-out active:scale-[0.98] ${
                  isActive
                    ? "bg-[#10B981] text-white font-semibold shadow-md shadow-emerald-950/20 translate-x-1"
                    : "text-[#9CA3AF] hover:bg-white/[0.08] hover:text-white hover:translate-x-1"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 ${
                      isActive ? "scale-105" : "group-hover:scale-110 group-hover:text-emerald-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer with Logged In User Profile & Logout */}
        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-white text-xs font-bold shadow-xs">
              <UserIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-semibold text-white">{user.name}</p>
                {isMaster && (
                  <span className="shrink-0 rounded bg-amber-400/20 px-1 py-0.2 text-[0.625rem] font-bold text-amber-300 ring-1 ring-amber-400/30">
                    마스터
                  </span>
                )}
              </div>
              <p className="truncate text-[0.6875rem] text-[#9CA3AF]">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-xs text-[#9CA3AF]">
            <Link href="/" className="flex items-center gap-1 hover:text-white transition-colors">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>고객 사이트</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1 hover:text-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>로그아웃</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      {mobileOpen && (
        <div
          role="button"
          tabIndex={0}
          aria-label="배경 닫기"
          onClick={() => setMobileOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setMobileOpen(false);
          }}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-5 py-8 sm:px-10 sm:py-10 max-w-7xl">{children}</main>

      {/* CheckOn Admin AI Assistant Floating Action Widget */}
      <AdminFloatingWidget />
    </div>
  );
}
