import { useInView, useSequence } from "./motion";

type Msg = { from: "customer" | "ai"; text: string };

const script: Msg[] = [
  { from: "customer", text: "이번주 토요일 4시 젤네일 가능할까요?" },
  { from: "ai", text: "토요일 4시는 예약이 어려워요. 5시 30분은 가능합니다." },
  { from: "customer", text: "제거도 같이 할게요." },
  { from: "ai", text: "제거를 포함하면 약 2시간이 필요해요. 5시 30분 예약으로 진행할까요?" },
];

const slots = ["14:00", "16:00", "17:30", "19:00"];

/** Frame index → what is visible. 0..3 messages, 4 summary, 5 confirmed. */
export function HeroDemo() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [frame] = useSequence(7, inView, 1700, 3200);
  const shown = Math.min(frame, 4);
  const removal = frame >= 3;
  const showSummary = frame >= 5;
  const confirmed = frame >= 6;

  // Slot state reflects the coordination happening in the chat.
  const slotState = (s: string) => {
    if (frame < 1) return "idle";
    if (s === "16:00") return "blocked";
    if (s === "19:00" && removal) return "blocked"; // 2h would pass closing
    if (s === "17:30") return "pick";
    return "idle";
  };

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[380px]">
      <div className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-[0_30px_60px_-30px_color-mix(in_oklab,var(--foreground)_25%,transparent)]">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <span className="text-[0.75rem] font-semibold tracking-[0.2em] text-foreground">
            MOMO NAIL
          </span>
          <span className="flex items-center gap-1.5 text-[0.6875rem] text-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            Call2Me 응대 중
          </span>
        </div>

        {/* availability strip */}
        <div className="border-b border-border px-5 py-3">
          <p className="text-[0.625rem] tracking-[0.16em] text-subtle">토 9/27 · 가능 시간</p>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {slots.map((s) => {
              const st = slotState(s);
              return (
                <span
                  key={s}
                  className={`rounded-md border py-1.5 text-center text-[0.75rem] tabular-nums transition-all duration-500 ${
                    st === "blocked"
                      ? "border-border text-subtle line-through opacity-50"
                      : st === "pick"
                        ? "border-brand bg-brand-soft text-foreground"
                        : "border-border text-body"
                  }`}
                >
                  {s}
                </span>
              );
            })}
          </div>
        </div>

        <div className="relative h-[330px] overflow-hidden px-5 py-5">
          <div
            className={`space-y-3.5 transition-all duration-700 ${showSummary ? "-translate-y-6 opacity-0" : ""}`}
          >
            {script.map((m, i) => (
              <div
                key={i}
                className={`flex transition-all duration-500 ${m.from === "customer" ? "justify-end" : ""} ${
                  i < shown ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                }`}
              >
                <p
                  className={`max-w-[82%] text-[0.875rem] leading-[1.6] ${
                    m.from === "customer"
                      ? "rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-primary-foreground"
                      : "rounded-2xl rounded-bl-md bg-secondary px-3.5 py-2.5 text-foreground"
                  }`}
                >
                  {m.text}
                </p>
              </div>
            ))}
            <div
              className={`flex gap-1 pl-1 transition-opacity ${frame === 4 ? "opacity-100" : "opacity-0"}`}
            >
              <span className="text-[0.6875rem] text-subtle">예약 내용 정리 중…</span>
            </div>
          </div>

          {/* summary */}
          <div
            className={`absolute inset-x-5 top-5 transition-all duration-700 ${
              showSummary ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
            }`}
          >
            <p className="eyebrow">예약 내용</p>
            <p className="mt-3 text-xl font-semibold text-foreground">젤네일 + 제거</p>
            <dl className="mt-5 space-y-2.5 text-sm">
              <Row k="일시" v="9/27 (토) 17:30" />
              <Row k="소요" v="약 2시간" />
              <Row k="금액" v="₩70,000" />
            </dl>
            <div
              className={`mt-6 flex h-12 items-center justify-center rounded-md text-sm font-medium transition-colors duration-500 ${
                confirmed ? "bg-brand text-brand-foreground" : "bg-primary text-primary-foreground"
              }`}
            >
              {confirmed ? "확인되었습니다" : "예약 내용 확인"}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-[0.6875rem] text-subtle">
        실제 응대 흐름을 재현한 예시입니다
      </p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-border pb-2.5">
      <dt className="text-subtle">{k}</dt>
      <dd className="text-foreground tabular-nums">{v}</dd>
    </div>
  );
}
