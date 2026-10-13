import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-8">
        {/* Top row: Brand logo left, Navigation right */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="flex items-center">
            <Logo size="md" />
          </Link>
          <nav className="flex flex-wrap gap-x-8 gap-y-2 text-sm font-medium text-[#6B7280]">
            <Link to="/about" className="transition-colors hover:text-[#111111]">
              서비스
            </Link>
            <Link to="/guide" className="transition-colors hover:text-[#111111]">
              FAQ
            </Link>
            <Link to="/experience" className="transition-colors hover:text-[#111111]">
              체험하기
            </Link>
            <Link to="/login" className="transition-colors hover:text-[#111111]">
              관리자 로그인
            </Link>
          </nav>
        </div>

        {/* Bottom row: Copyright left, 대표 이선용 우측 배치 */}
        <div className="flex flex-col gap-2 border-t border-[#F3F4F6] pt-6 text-xs text-[#6B7280] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 CheckOn. All rights reserved.</p>
          <div className="flex items-center gap-2.5 text-xs text-[#4B5563]">
            <span className="font-semibold text-[#111111]">대표 이선용</span>
            <span className="text-[#D1D5DB]">·</span>
            <span>Powered by CheckOn</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
