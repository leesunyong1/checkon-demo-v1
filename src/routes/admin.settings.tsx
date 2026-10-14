import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { formatPrice, menuItems } from "@/lib/demo-data";
import { subscribeBetaApplicants, type BetaApplicant } from "@/lib/beta-applicants";
import { useAuth } from "@/lib/auth-store";
import { Users, Phone, Copy, Cloud, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "매장 규칙 및 설정 — CheckOn 사업자" },
      { name: "description", content: "영업시간, 예약 간격과 메뉴를 관리합니다." },
      { property: "og:title", content: "매장 규칙 및 설정 — CheckOn 사업자" },
      { property: "og:description", content: "가게 규칙과 메뉴를 한 화면에서 설정합니다." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Settings,
});

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="py-3.5 border-b border-[#F3F4F6] dark:border-zinc-800 last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100">{label}</span>
          {hint && <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">{hint}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

function Settings() {
  const { isMaster, masterEmail } = useAuth();
  const [closedDay, setClosedDay] = useState("일");
  const [saved, setSaved] = useState(false);
  const [applicants, setApplicants] = useState<BetaApplicant[]>([]);
  const [isLiveFromFirestore, setIsLiveFromFirestore] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeBetaApplicants((list, fromDb) => {
      setApplicants(list);
      setIsLiveFromFirestore(fromDb);
    });
    return () => unsubscribe();
  }, []);

  const handleCopyApplicants = () => {
    if (applicants.length === 0) return;
    const text = JSON.stringify(applicants, null, 2);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-3xl space-y-8 animate-in fade-in duration-300">
      <div className="border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
          매장 규칙 및 설정
        </h1>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
          고객에게 자동 안내할 운영 규칙과 메뉴 정보를 설정합니다.
        </p>
      </div>

      {/* Operating Rules Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100 border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
          운영 시간 및 예약 규칙
        </h2>

        <div>
          <Field label="영업시간" hint="예약 가능한 시작과 종료 시간입니다.">
            <input
              aria-label="영업 시작 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="10:00"
            />
            <span className="text-[#9CA3AF] dark:text-zinc-500">—</span>
            <input
              aria-label="영업 종료 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="20:00"
            />
          </Field>

          <Field label="브레이크타임" hint="휴게 및 식사 시간으로 예약이 제외됩니다.">
            <input
              aria-label="브레이크 시작 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="13:00"
            />
            <span className="text-[#9CA3AF] dark:text-zinc-500">—</span>
            <input
              aria-label="브레이크 종료 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="14:00"
            />
          </Field>

          <Field label="예약 간격" hint="고객에게 안내할 예약 슬롯 단위입니다.">
            <input
              aria-label="예약 간격"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="15분"
            />
          </Field>

          <Field label="버퍼 타임" hint="시술 사이 위생 관리 및 정리 시간입니다.">
            <input
              aria-label="버퍼 타임"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="10분"
            />
          </Field>

          <Field label="신규 고객 예약금" hint="노쇼 방지를 위한 필수 예약금 안내입니다.">
            <label className="flex items-center gap-2 text-sm text-[#111111] dark:text-zinc-200 font-medium cursor-pointer">
              <input
                type="checkbox"
                aria-label="신규 고객 예약금 필수"
                defaultChecked
                className="size-4.5 rounded accent-[#10B981]"
              />
              필수 안내
            </label>
          </Field>

          <div className="pt-3">
            <p className="text-sm font-semibold text-[#111111] dark:text-zinc-100">정기 휴무일</p>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400 mb-3">
              휴무일에는 예약 제안이 생성되지 않습니다.
            </p>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {["월", "화", "수", "목", "금", "토", "일"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setClosedDay(d)}
                  className={`h-10 rounded-xl text-xs font-semibold transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${
                    closedDay === d
                      ? "bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 hover:bg-zinc-900 dark:hover:bg-emerald-400 hover:text-white dark:hover:text-zinc-950 shadow-xs"
                      : "border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#4B5563] dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-[#111111] dark:hover:text-white"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Menu Management Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
          <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
            메뉴 및 시술 항목
          </h2>
          <Button
            variant="plain"
            className="h-8 rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 text-xs font-medium text-[#111111] dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 hover:text-[#111111] dark:hover:text-white"
          >
            + 메뉴 추가
          </Button>
        </div>

        <ul className="divide-y divide-[#F3F4F6] dark:divide-zinc-800 mt-1">
          {menuItems.map((m) => (
            <li key={m.name} className="flex items-center justify-between py-3.5">
              <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100">
                {m.name}
              </span>
              <div className="text-right">
                <p className="text-sm font-bold tabular-nums text-[#111111] dark:text-zinc-100">
                  {formatPrice(m.price)}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 tabular-nums">
                  {m.minutes}분 소요
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Beta Applicants Monitoring Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-3 gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#10B981]" />
            <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
              1기 베타테스터 신청 접수 현황
            </h2>
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {applicants.length}명
            </span>

            {isLiveFromFirestore ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[0.625rem] font-semibold text-emerald-700 dark:text-emerald-400">
                <Cloud className="h-3 w-3" />
                Firestore 실시간
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.625rem] font-medium text-subtle">
                로컬 캐시
              </span>
            )}
          </div>

          {applicants.length > 0 && (
            <button
              type="button"
              onClick={handleCopyApplicants}
              className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? "클립보드 복사됨!" : "JSON 복사"}</span>
            </button>
          )}
        </div>

        {/* Master Account Status Banner */}
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-3 text-xs leading-relaxed">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
            <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>마스터 관리자: {masterEmail}</span>
            {isMaster && (
              <span className="rounded bg-amber-200/80 dark:bg-amber-800/60 px-1.5 py-0.5 text-[0.625rem] font-bold text-amber-950 dark:text-amber-200">
                인증됨 ✓
              </span>
            )}
          </div>
          <p className="mt-1 text-[0.6875rem] text-amber-800/80 dark:text-amber-300/80">
            신규 신청서가 접수되면 Firebase Firestore 데이터베이스에 자동 영구 보관되며, 마스터
            이메일(
            {masterEmail})로 알림 메일이 즉시 자동 발송됩니다.
          </p>
        </div>

        {applicants.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#6B7280] dark:text-zinc-400 space-y-1">
            <p className="font-medium">아직 접수된 베타테스터 신청 내역이 없습니다.</p>
            <p className="text-[0.6875rem] text-[#9CA3AF]">
              고객용 사이트의 [베타테스터 모집] 페이지에서 원장님 신청서가 제출되면 이곳에 즉시
              실시간으로 누적됩니다.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {applicants.map((app) => (
              <div
                key={app.id}
                className="rounded-xl border border-border/80 bg-zinc-50/60 dark:bg-zinc-800/40 p-4 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#111111] dark:text-white">
                      {app.name}
                    </span>
                    <span className="rounded bg-zinc-200 dark:bg-zinc-700 px-2 py-0.5 text-[0.6875rem] font-medium text-body">
                      {app.industry}
                    </span>
                    <span className="rounded bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[0.6875rem] font-medium text-emerald-700 dark:text-emerald-400">
                      {app.operationType}
                    </span>
                    {app.region && (
                      <span className="text-subtle text-[0.6875rem]">{app.region}</span>
                    )}
                  </div>
                  <span className="text-[0.6875rem] text-subtle">
                    {new Date(app.createdAt).toLocaleString("ko-KR", {
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-body font-medium">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3 text-emerald-600" />
                    <span>
                      {app.contactMethod}: {app.contactInfo}
                    </span>
                  </span>
                  {app.bookingMethods?.length > 0 && (
                    <span className="text-subtle">현재 방식: {app.bookingMethods.join(", ")}</span>
                  )}
                </div>

                <div className="rounded-lg bg-white dark:bg-zinc-900 p-2.5 text-body text-[0.6875rem] leading-relaxed border border-border/50">
                  <strong className="text-foreground">고민/업무:</strong> {app.painPoint}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div>
        <Button
          onClick={() => {
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
          }}
          className="h-12 w-full rounded-full bg-[#111111] dark:bg-emerald-500 text-sm font-semibold text-white dark:text-zinc-950 transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] hover:bg-black dark:hover:bg-emerald-400 hover:text-white dark:hover:text-zinc-950 shadow-sm hover:shadow-md"
        >
          {saved ? "설정이 저장되었습니다 ✓" : "설정 저장하기"}
        </Button>
      </div>
    </div>
  );
}
