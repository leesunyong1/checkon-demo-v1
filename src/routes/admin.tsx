import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import {
  Home,
  MessageSquare,
  Calendar,
  Settings as SettingsIcon,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AdminFloatingWidget } from "@/components/admin/AdminFloatingWidget";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

const navItems = [
  { to: "/admin", label: "홈", icon: Home, exact: true },
  { to: "/admin/conversations", label: "문의", icon: MessageSquare, exact: false },
  { to: "/admin/reservations", label: "예약", icon: Calendar, exact: false },
  { to: "/admin/settings", label: "매장 규칙", icon: SettingsIcon, exact: false },
] as const;

function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 flex flex-col lg:flex-row font-sans transition-colors">
      {/* Mobile Top Navbar */}
      <header className="lg:hidden sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 bg-[#111111] px-5 text-white">
        <Link to="/admin" onClick={() => setMobileOpen(false)}>
          <Logo inverted size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle size="sm" className="bg-white/10 border-white/20 text-white" />
          <button
            type="button"
            aria-label="메뉴 열기"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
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
          <Link to="/admin" onClick={() => setMobileOpen(false)}>
            <Logo inverted size="md" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle
              size="sm"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            />
            <button
              type="button"
              aria-label="사이드바 닫기"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-zinc-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 space-y-1.5 px-3.5 py-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.exact }}
                onClick={() => setMobileOpen(false)}
                className="group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#9CA3AF] transition-all hover:bg-white/5 hover:text-white"
                activeProps={{
                  className: "bg-white/10 text-white font-semibold shadow-xs ring-1 ring-white/10",
                }}
              >
                <Icon className="h-4 w-4 shrink-0 transition-colors group-hover:text-white" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Store Profile & Actions at Bottom */}
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#10B981] text-xs font-bold text-white shadow-xs">
              MN
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">모모네일</p>
              <p className="truncate text-[0.6875rem] text-[#9CA3AF]">신사본점 · 원장님</p>
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-xs text-[#9CA3AF]">
            <Link to="/" className="flex items-center gap-1 hover:text-white transition-colors">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>고객 사이트</span>
            </Link>
            <Link
              to="/login"
              className="flex items-center gap-1 hover:text-red-400 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>로그아웃</span>
            </Link>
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
      <main className="flex-1 min-w-0 px-5 py-8 sm:px-10 sm:py-10 max-w-7xl">
        <Outlet />
      </main>

      {/* CheckOn Admin AI Assistant Floating Action Widget */}
      <AdminFloatingWidget />
    </div>
  );
}
