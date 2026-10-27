"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Users,
  Store,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  Phone,
  Mail,
  MessageSquare,
  Sparkles,
  ExternalLink,
  UserCheck,
  XCircle,
  Copy,
  Check,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, getApprovedTesters, setTesterApproved } from "@/lib/auth-store";
import { subscribeBetaApplicants, type BetaApplicant } from "@/lib/beta-applicants";
import { getStoredShopProfile } from "@/lib/shop-store";

export default function MasterDashboardPage() {
  const { user, isMaster, loading } = useAuth();
  const router = useRouter();

  const [applicants, setApplicants] = useState<BetaApplicant[]>([]);
  const [approvedList, setApprovedList] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved">("all");
  const [manualInput, setManualInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 권한 검사: 마스터 계정이 아니면 /admin으로 튕겨냄
  useEffect(() => {
    if (!loading && !isMaster) {
      toast.error("플랫폼 총괄 관리자는 마스터 계정 전용 공간입니다.");
      router.push("/admin");
    }
  }, [loading, isMaster, router]);

  // 실시간 베타 신청자 목록 및 승인 테스터 목록 동기화
  useEffect(() => {
    const syncApproved = () => {
      setApprovedList(getApprovedTesters());
    };
    syncApproved();
    window.addEventListener("checkon_testers_updated", syncApproved);
    window.addEventListener("storage", syncApproved);

    // 베타 신청자 실시간 구독 (Supabase + LocalStorage)
    const unsubscribe = subscribeBetaApplicants((data) => {
      setApplicants(data);
    });

    return () => {
      window.removeEventListener("checkon_testers_updated", syncApproved);
      window.removeEventListener("storage", syncApproved);
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  // 특정 신청자가 승인되었는지 확인
  const isApplicantApproved = useCallback(
    (app: BetaApplicant) => {
      return (
        approvedList.includes(app.contactInfo) ||
        approvedList.includes(app.id) ||
        approvedList.includes(app.name)
      );
    },
    [approvedList],
  );

  // 신청자 원클릭 승인 토글
  const handleToggleApprove = (app: BetaApplicant) => {
    const current = isApplicantApproved(app);
    const nextApproved = !current;

    // 연락처 및 ID 기준으로 테스터 승인 처리
    setTesterApproved(app.contactInfo, nextApproved);
    if (app.id) setTesterApproved(app.id, nextApproved);

    if (nextApproved) {
      toast.success(`'${app.name}' 대표님이 정식 테스터로 승인되었습니다!`, {
        description: "이제 해당 대표님의 매장 등록 및 실시간 캘린더 기능이 정상 활성화됩니다.",
      });
    } else {
      toast.info(`'${app.name}' 대표님의 승인이 대기 상태로 전환되었습니다.`);
    }
  };

  // 수동 직접 승인 추가
  const handleManualApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) {
      toast.error("승인할 사장님의 이메일 또는 연락처를 입력해주세요.");
      return;
    }
    setTesterApproved(manualInput.trim(), true);
    toast.success(`'${manualInput.trim()}' 계정이 마스터 권한으로 즉시 승인되었습니다!`);
    setManualInput("");
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("연락처가 클립보드에 복사되었습니다.");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // 통계 계산
  const stats = useMemo(() => {
    const total = applicants.length;
    const approved = applicants.filter((a) => isApplicantApproved(a)).length;
    const pending = total - approved;

    // 등록된 전체 매장 수 집계 (로컬 스토리지 ALL_SHOPS_KEY 기준)
    let shopCount = 1;
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("checkon_all_shops");
        if (raw) {
          shopCount = Math.max(1, Object.keys(JSON.parse(raw)).length);
        }
      } catch {
        // ignore
      }
    }

    return {
      total,
      approved,
      pending,
      shopCount,
      totalUsers: Math.max(total, approvedList.length + 2),
    };
  }, [applicants, approvedList, isApplicantApproved]);

  // 필터링된 신청자 목록
  const filteredApplicants = useMemo(() => {
    return applicants.filter((app) => {
      const isApp = isApplicantApproved(app);
      if (statusFilter === "pending" && isApp) return false;
      if (statusFilter === "approved" && !isApp) return false;

      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        app.name.toLowerCase().includes(term) ||
        app.contactInfo.toLowerCase().includes(term) ||
        app.industry.toLowerCase().includes(term) ||
        (app.region && app.region.toLowerCase().includes(term)) ||
        app.painPoint.toLowerCase().includes(term)
      );
    });
  }, [applicants, statusFilter, searchTerm, isApplicantApproved]);

  if (loading || !isMaster) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="h-8 w-8 animate-spin rounded-full border-3 border-emerald-500 border-t-transparent" />
          <p className="text-xs text-zinc-500 font-medium">마스터 권한 확인 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 mb-2">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>최고 관리자 전용 (Master Console)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-white">
            플랫폼 총괄 관리 & 사장님 승인
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#6B7280] dark:text-zinc-400">
            체크온 1기 베타 테스터 신청자를 실시간으로 확인하고, 원클릭으로 테스터 권한을 승인 및
            활성화합니다.
          </p>
        </div>
      </div>

      {/* 2. Key Metrics KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {/* Total Applicants */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-semibold">
            <span>총 베타 신청자</span>
            <Users className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-foreground tabular-nums">
            {stats.total}
            <span className="text-sm font-semibold text-zinc-400 ml-1">명</span>
          </p>
          <p className="mt-1 text-[0.6875rem] text-zinc-400">온라인 신청서 접수 합계</p>
        </div>

        {/* Pending Approval */}
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800/80 bg-amber-50/30 dark:bg-amber-950/20 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-amber-700 dark:text-amber-400 text-xs font-bold">
            <span>승인 대기 사장님</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-amber-700 dark:text-amber-400 tabular-nums">
            {stats.pending}
            <span className="text-sm font-semibold text-amber-600/70 ml-1">명</span>
          </p>
          <p className="mt-1 text-[0.6875rem] text-amber-600/80 font-medium">마스터 수락 필요</p>
        </div>

        {/* Approved Testers */}
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/30 dark:bg-emerald-950/20 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-bold">
            <span>정식 승인 사장님</span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums">
            {stats.approved}
            <span className="text-sm font-semibold text-emerald-600/70 ml-1">명</span>
          </p>
          <p className="mt-1 text-[0.6875rem] text-emerald-600/80 font-medium">
            매장 기능 활성화됨
          </p>
        </div>

        {/* Total Registered Shops */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-semibold">
            <span>발급된 매장 링크</span>
            <Store className="h-4 w-4 text-teal-500" />
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-foreground tabular-nums">
            {stats.shopCount}
            <span className="text-sm font-semibold text-zinc-400 ml-1">곳</span>
          </p>
          <p className="mt-1 text-[0.6875rem] text-zinc-400">고유 URL 활성 매장</p>
        </div>
      </div>

      {/* 3. Direct Manual Approval Form */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              <span>특정 사장님 계정 직접 즉시 승인</span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              지인이나 오프라인 미팅 등 직접 요청받은 사장님의 이메일 또는 전화번호를 입력하면 즉시
              테스터로 활성화됩니다.
            </p>
          </div>

          <form onSubmit={handleManualApprove} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="예: owner@naver.com 또는 01012345678"
              className="h-10 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800/80 px-3.5 text-xs text-foreground placeholder:text-zinc-400 outline-none focus:ring-1 focus:ring-emerald-500 w-full sm:w-72"
            />
            <button
              type="submit"
              className="h-10 shrink-0 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
            >
              즉시 승인
            </button>
          </form>
        </div>
      </div>

      {/* 4. Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              statusFilter === "all"
                ? "bg-[#111111] dark:bg-white text-white dark:text-zinc-900 shadow-xs"
                : "border border-border bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100"
            }`}
          >
            전체 ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("pending")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              statusFilter === "pending"
                ? "bg-amber-600 text-white shadow-xs"
                : "border border-border bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100"
            }`}
          >
            ⏳ 대기 중 ({stats.pending})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("approved")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              statusFilter === "approved"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-border bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100"
            }`}
          >
            ✓ 승인 완료 ({stats.approved})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="이름, 매장명, 연락처, 업종 검색"
            className="w-full rounded-xl border border-border bg-white dark:bg-zinc-800/80 pl-9 pr-3 py-2 text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 shadow-2xs"
          />
        </div>
      </div>

      {/* 5. Beta Applicants Table */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden shadow-2xs">
        <div className="border-b border-border p-4 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-300">
          <span>신청자 목록 ({filteredApplicants.length}명)</span>
          <span className="text-[0.6875rem] text-zinc-400">
            우측 '승인하기' 버튼을 누르면 해당 사장님의 서비스 이용 권한이 활성화됩니다.
          </span>
        </div>

        {filteredApplicants.length === 0 ? (
          <div className="py-16 text-center text-xs text-zinc-400 space-y-2">
            <Users className="h-8 w-8 mx-auto text-zinc-300 dark:text-zinc-600" />
            <p className="font-semibold text-zinc-700 dark:text-zinc-300">
              조건에 맞는 신청자가 없습니다.
            </p>
            <p className="text-zinc-400">상단 검색어나 필터를 변경해 보세요.</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {filteredApplicants.map((app) => {
              const approved = isApplicantApproved(app);
              const formattedDate = app.createdAt ? app.createdAt.slice(0, 10) : "최근";

              return (
                <div
                  key={app.id}
                  className={`p-4 sm:p-5 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    approved
                      ? "bg-emerald-500/[0.02] hover:bg-emerald-500/[0.05]"
                      : "bg-white dark:bg-[#121215] hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                  }`}
                >
                  {/* Left: Applicant Details */}
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground">{app.name}</span>
                      <span className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] font-semibold text-zinc-600 dark:text-zinc-300">
                        {app.industry}
                      </span>
                      <span className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] text-zinc-500">
                        {app.operationType}
                      </span>
                      {app.region && (
                        <span className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] text-zinc-500">
                          {app.region}
                        </span>
                      )}

                      {/* Approval Status Badge */}
                      {approved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[0.6875rem] font-bold text-emerald-800 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>승인 완료 (활성)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 text-[0.6875rem] font-bold text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700">
                          <Clock className="h-3 w-3 text-amber-600" />
                          <span>승인 대기</span>
                        </span>
                      )}
                    </div>

                    {/* Contact Info & Preferred Method */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="flex items-center gap-1 font-mono font-medium text-zinc-700 dark:text-zinc-300">
                        {app.contactMethod === "카카오톡" ? (
                          <MessageSquare className="h-3.5 w-3.5 text-amber-500" />
                        ) : app.contactMethod === "이메일" ? (
                          <Mail className="h-3.5 w-3.5 text-blue-500" />
                        ) : (
                          <Phone className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        <span>{app.contactInfo}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleCopy(app.contactInfo, app.id)}
                        className="text-[0.6875rem] text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 flex items-center gap-0.5 cursor-pointer"
                      >
                        {copiedId === app.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copiedId === app.id ? "복사됨" : "복사"}</span>
                      </button>

                      <span className="text-zinc-300 dark:text-zinc-700">·</span>
                      <span className="text-[0.6875rem] text-zinc-400 tabular-nums">
                        신청일: {formattedDate}
                      </span>
                    </div>

                    {/* Pain Point Summary */}
                    {app.painPoint && (
                      <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/40 p-2.5 text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200/60 dark:border-zinc-800 leading-relaxed">
                        <strong className="text-zinc-900 dark:text-white mr-1">대표님 고민:</strong>
                        <span>{app.painPoint}</span>
                      </div>
                    )}
                  </div>

                  {/* Right: Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    {approved ? (
                      <button
                        type="button"
                        onClick={() => handleToggleApprove(app)}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all cursor-pointer active:scale-95"
                      >
                        승인 보류로 전환
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleApprove(app)}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-xs font-bold transition-all shadow-xs hover:shadow-sm cursor-pointer active:scale-95 flex items-center gap-1.5"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>수락 및 승인하기</span>
                      </button>
                    )}

                    {app.contactMethod === "전화" && (
                      <a
                        href={`tel:${app.contactInfo}`}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        title="전화 걸기"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
