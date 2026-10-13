import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { formatPrice, menuItems } from "@/lib/demo-data";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [
    { title: "설정 — CheckOn 사업자" },
    { name: "description", content: "영업시간, 예약 간격과 메뉴를 관리합니다." },
    { property: "og:title", content: "설정 — CheckOn 사업자" },
    { property: "og:description", content: "가게 규칙과 메뉴를 한 화면에서 설정합니다." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Settings,
});

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <div>
    <div className="flex min-h-11 items-end justify-between gap-3">
      <span className="pb-2 text-[0.9375rem] font-medium text-foreground">{label}</span>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
    {hint && <p className="editorial-caption mt-2">{hint}</p>}
  </div>;
}

function Settings() {
  return <div className="editorial-page max-w-3xl">
    <header className="mb-10">
      <h1 className="display-lg">설정</h1>
      <p className="mt-3 text-sm leading-relaxed text-body">고객에게 안내할 운영 규칙과 메뉴 정보를<br />정밀하게 구성합니다.</p>
    </header>
    <section>
      <h2 className="editorial-section-title eyebrow">운영 설정</h2>
      <div className="mt-6 space-y-5">
        <Field label="영업시간">
          <input aria-label="영업 시작 시간" className="editorial-input" defaultValue="10:00" />
          <span className="text-subtle">—</span>
          <input aria-label="영업 종료 시간" className="editorial-input" defaultValue="20:00" />
        </Field>
        <Field label="브레이크타임">
          <input aria-label="브레이크 시작 시간" className="editorial-input" defaultValue="13:00" />
          <span className="text-subtle">—</span>
          <input aria-label="브레이크 종료 시간" className="editorial-input" defaultValue="14:00" />
        </Field>
        <Field label="예약 간격" hint="고객에게 노출되는 예약 단위입니다.">
          <input aria-label="예약 간격" className="editorial-input" defaultValue="15분" />
        </Field>
        <Field label="버퍼 타임" hint="시술 사이 정리를 위한 최소 확보 시간입니다.">
          <input aria-label="버퍼 타임" className="editorial-input" defaultValue="10분" />
        </Field>
        <Field label="신규 고객 예약금">
          <label className="flex h-11 items-center gap-3 text-sm text-body">필수
            <input type="checkbox" aria-label="신규 고객 예약금 필수" defaultChecked className="size-5 accent-primary" />
          </label>
        </Field>
        <div className="pt-2">
          <p className="editorial-caption mb-3">휴무일 선택</p>
          <div className="grid grid-cols-7 gap-1">
            {["월", "화", "수", "목", "금", "토", "일"].map(d => <Button key={d} variant="plain" type="button" className={`h-11 rounded-none border p-0 ${d === "일" ? "border-foreground bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" : "border-border text-body hover:border-input"}`}>{d}</Button>)}
          </div>
        </div>
      </div>
    </section>
    <section className="mt-10">
      <div className="editorial-section-title flex items-end justify-between">
        <h2 className="eyebrow">메뉴 구성</h2>
        <Button variant="plain" className="h-auto p-0 text-xs font-semibold text-subtle">메뉴 추가</Button>
      </div>
      <ul className="divide-y divide-border">
        {menuItems.map(m => <li key={m.name} className="flex items-start justify-between gap-3 py-4">
          <span className="text-[0.9375rem] text-foreground">{m.name}</span>
          <div className="shrink-0 text-right tabular-nums">
            <p className="text-[0.9375rem] font-medium text-foreground">{formatPrice(m.price)}</p>
            <p className="editorial-caption mt-1">{m.minutes}분</p>
          </div>
        </li>)}
      </ul>
    </section>
    <div className="mt-10 pt-4"><Button className="h-13 w-full rounded-none font-semibold">설정 저장하기</Button></div>
  </div>;
}
