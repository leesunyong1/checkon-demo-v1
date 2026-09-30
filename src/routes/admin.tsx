import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

const nav = [
  { to: "/admin", label: "Overview", exact: true },
  { to: "/admin/reservations", label: "Reservations" },
  { to: "/admin/conversations", label: "Conversations" },
  { to: "/admin/settings", label: "Settings" },
] as const;

function AdminLayout() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-[2px]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link to="/admin">
              <Logo />
            </Link>
            <span className="hidden text-xs text-subtle sm:inline">사업자</span>
          </div>
          <Link to="/login" className="text-sm text-subtle hover:text-foreground">
            로그아웃
          </Link>
        </div>
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <nav className="-mb-px flex gap-6 overflow-x-auto">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: "exact" in n ? n.exact : false }}
                className="border-b-2 border-transparent py-3 text-sm whitespace-nowrap text-subtle transition-colors hover:text-foreground"
                activeProps={{ className: "border-foreground text-foreground" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <Outlet />
      </main>
    </div>
  );
}
