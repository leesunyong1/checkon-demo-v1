import { createFileRoute } from "@tanstack/react-router";
import { formatPrice, menuItems } from "@/lib/demo-data";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "설정 — Call2Me 사업자" },
      {
        name: "description",
        content: "영업시간, 브레이크타임, 예약 간격, 버퍼, 메뉴를 한 화면에서 설정합니다.",
      },
      { property: "og:title", content: "설정 — Call2Me 사업자" },
      { property: "og:description", content: "가게 규칙과 메뉴를 한 화면에서 설정합니다." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Settings,
});

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
      <div>
        <p className="text-sm text-foreground">{label}</p>
        {hint ? <p className="mt-1 text-xs text-subtle">{hint}</p> : null}
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

const inputClass =
  "h-11 w-28 rounded-md border border-input bg-card px-3 text-sm tabular-nums text-foreground outline-none focus:border-ring";

function Settings() {
  return (
    <div className="max-w-3xl">
      <h1 className="display-lg">설정</h1>
      <p className="mt-3 text-sm text-body">
        여기서 정한 규칙에 맞춰 업무 파트너가 고객에게 가능한 시간을 안내합니다.
      </p>

      <section className="mt-8 overflow-hidden rounded-lg border border-border bg-card">
        <Field label="영업시간">
          <input className={inputClass} defaultValue="10:00" />
          <span className="text-subtle">—</span>
          <input className={inputClass} defaultValue="20:00" />
        </Field>
        <Field label="브레이크타임">
          <input className={inputClass} defaultValue="13:00" />
          <span className="text-subtle">—</span>
          <input className={inputClass} defaultValue="14:00" />
        </Field>
        <Field label="예약 간격" hint="예약 가능한 시간을 이 단위로 안내합니다.">
          <input className={inputClass} defaultValue="15분" />
        </Field>
        <Field label="버퍼" hint="시술 사이에 확보하는 정리 시간입니다.">
          <input className={inputClass} defaultValue="10분" />
        </Field>
        <Field label="신규 고객" hint="첫 예약 고객에게 예약금을 안내합니다.">
          <label className="inline-flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" defaultChecked className="size-4 accent-[var(--brand)]" />
            예약금 필요
          </label>
        </Field>
        <div className="flex items-center justify-between px-5 py-5 sm:px-6">
          <p className="text-sm text-foreground">휴무일</p>
          <div className="flex gap-1.5">
            {["월", "화", "수", "목", "금", "토", "일"].map((d) => (
              <button
                key={d}
                type="button"
                className={`size-10 rounded-md border text-sm ${
                  d === "일"
                    ? "border-foreground bg-primary text-primary-foreground"
                    : "border-border bg-card text-body"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between">
          <h2 className="eyebrow">메뉴 관리</h2>
          <button className="text-sm text-subtle hover:text-foreground">메뉴 추가</button>
        </div>
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {menuItems.map((m) => (
            <li
              key={m.name}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"
            >
              <span className="text-sm text-foreground">{m.name}</span>
              <span className="flex items-center gap-5 text-sm tabular-nums text-body">
                <span>{formatPrice(m.price)}</span>
                <span className="text-subtle">{m.minutes}분</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <button className="h-13 min-h-[3.25rem] rounded-md bg-primary px-7 text-sm font-medium text-primary-foreground">
          저장
        </button>
      </div>
    </div>
  );
}
