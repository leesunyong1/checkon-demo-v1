import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Reveal, useInView, useSequence } from "./motion";

/* ---------- 02 Steps ---------- */

const steps = [
  { n: "01", title: "편하게 말하기", body: "고객이 원하는 시술을 문장 그대로 말합니다." },
  {
    n: "02",
    title: "가능한 시간 안내",
    body: "영업시간, 브레이크타임, 버퍼, 시술시간, 기존 예약을 반영합니다.",
  },
  { n: "03", title: "내용 확인", body: "이미 조율된 예약 내용을 고객이 한 번 확인합니다." },
];

export function StepsSection() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [auto, setAuto] = useSequence(3, inView, 2600, 2600);
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? auto;

  return (
    <section className="border-t border-border">
      <div ref={ref} className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <Reveal>
          <p className="eyebrow">How it works</p>
          <h2 className="display-lg mt-5 max-w-lg">예약은 세 마디면 끝납니다.</h2>
        </Reveal>
        <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_420px] lg:gap-20">
          <div className="divide-y divide-border border-y border-border">
            {steps.map((s, i) => (
              <Button
                variant="plain"
                key={s.n}
                type="button"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setAuto(i)}
                className="group flex h-auto w-full items-start justify-start whitespace-normal rounded-none px-0 gap-6 py-7 text-left"
              >
                <span
                  className={`mt-1 text-xs tabular-nums tracking-normal transition-colors ${active === i ? "text-brand" : "text-subtle"}`}
                >
                  {s.n}
                </span>
                <span className="flex-1">
                  <span
                    className={`block text-xl font-medium transition-colors ${active === i ? "text-foreground" : "text-subtle"}`}
                  >
                    {s.title}
                  </span>
                  <span
                    className={`grid transition-all duration-500 ${active === i ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <span className="overflow-hidden text-sm leading-[1.8] text-body">
                      {s.body}
                    </span>
                  </span>
                </span>
              </Button>
            ))}
          </div>
          <div className="border-t border-foreground pt-6 sm:pt-7">
            <StepPreview step={active} />
          </div>
        </div>
      </div>
    </section>
  );
}

function StepPreview({ step }: { step: number }) {
  return (
    <div className="relative min-h-[240px]">
      <Panel on={step === 0}>
        <p className="eyebrow">고객 메시지</p>
        <p className="mt-5 rounded-md rounded-br-none bg-primary px-4 py-3 text-[0.9375rem] leading-[1.6] text-primary-foreground">
          토요일 오후에 젤네일이랑 제거 같이 하고 싶어요
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {["시술: 젤네일", "추가: 제거", "날짜: 토요일", "시간대: 오후"].map((t) => (
            <span key={t} className="rounded-md border border-border px-2.5 py-1 text-xs text-body">
              {t}
            </span>
          ))}
        </div>
      </Panel>
      <Panel on={step === 1}>
        <p className="eyebrow">토 9/27 가능 시간</p>
        <div className="mt-5 space-y-2">
          {[
            ["13:00", "기존 예약", false],
            ["15:00", "브레이크타임", false],
            ["17:30", "가능 · 2시간", true],
            ["19:00", "마감 초과", false],
          ].map(([t, why, ok]) => (
            <div
              key={t as string}
              className={`flex items-center justify-between rounded-md border px-4 py-2.5 text-sm ${ok ? "border-brand bg-brand-soft text-foreground" : "border-border text-subtle"}`}
            >
              <span className="tabular-nums">{t}</span>
              <span className="text-xs">{why}</span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel on={step === 2}>
        <p className="eyebrow">예약 내용</p>
        <p className="mt-4 text-2xl font-semibold text-foreground">젤네일 + 제거</p>
        <p className="mt-2 text-sm text-body">9/27 (토) 17:30 · ₩70,000</p>
        <div className="mt-7 flex h-12 items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground">
          예약 내용 확인
        </div>
      </Panel>
    </div>
  );
}

function Panel({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`absolute inset-0 transition-all duration-500 ${on ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"}`}
    >
      {children}
    </div>
  );
}

/* ---------- 03 Workflow ---------- */

const flow = ["문의", "예약 의도", "조건 확인", "시간 조율", "Smart Handoff", "원장 확인"];

export function WorkflowSection() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [i] = useSequence(flow.length, inView, 1300, 2800);
  return (
    <section className="border-t border-border">
      <div
        ref={ref}
        className="mx-auto grid max-w-6xl gap-16 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-2 lg:items-center"
      >
        <Reveal>
          <p className="eyebrow">CheckOn</p>
          <h2 className="display-xl mt-6">
            대답만 하는 것이 아니라,
            <br />
            예약 업무를 끝내는 파트너.
          </h2>
          <p className="mt-7 max-w-md text-base leading-[1.85] text-body">
            문의를 받고 끝나는 것이 아니라, 원장님 확인 직전까지 예약을 끌고 갑니다.
          </p>
        </Reveal>
        <Reveal delay={120}>
          <ol className="relative ml-2 border-l border-border">
            {/* moving dot */}
            <span
              aria-hidden
              className="absolute -left-[5px] h-[9px] w-[9px] rounded-full bg-brand transition-transform duration-700 ease-out"
              style={{ transform: `translateY(${i * 56 + 23}px)` }}
            />
            {flow.map((f, k) => (
              <li key={f} className="flex h-14 items-center pl-8">
                <span
                  className={`text-lg transition-colors duration-500 ${k === i ? "font-medium text-foreground" : k < i ? "text-body" : "text-subtle/60"}`}
                >
                  {f}
                </span>
                {k < i ? <span className="ml-3 text-xs text-subtle">완료</span> : null}
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 04 AI vs Engine ---------- */

const engine = ["가격", "소요시간", "영업시간", "브레이크", "버퍼", "기존예약", "가능시간"];

export function EngineSection() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  // 0 msg · 1 AI parse · 2..8 engine checks · 9 response
  const [i] = useSequence(10, inView, 650, 3000);
  return (
    <section className="border-t border-border bg-card">
      <div ref={ref} className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <Reveal>
          <p className="eyebrow">Architecture</p>
          <h2 className="display-lg mt-5 max-w-2xl">
            고객의 말을 이해하고,
            <br />
            매장의 규칙으로 시간을 정합니다.
          </h2>
        </Reveal>

        <div className="mt-16 grid gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-stretch">
          <Node label="Customer message" on={i >= 0}>
            <p className="text-[0.9375rem] leading-[1.7] text-foreground">
              "토요일 4시에 제거하고 젤네일 하고 싶어요."
            </p>
          </Node>
          <Arrow on={i >= 1} />
          <Node label="업무 파트너 · 이해" on={i >= 1}>
            <dl className="space-y-2 text-sm">
              {[
                ["의도", "예약"],
                ["시술", "젤네일"],
                ["추가", "제거"],
                ["희망", "토 16:00"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-subtle">{k}</dt>
                  <dd className="text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </Node>
          <Arrow on={i >= 2} />
          <Node label="CheckOn Engine · 결정" on={i >= 2}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
              {engine.map((e, k) => (
                <li key={e} className="flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${i >= k + 2 ? "bg-brand" : "bg-border"}`}
                  />
                  <span className={i >= k + 2 ? "text-foreground" : "text-subtle"}>{e}</span>
                </li>
              ))}
            </ul>
            <p
              className={`mt-4 border-t border-border pt-3 text-sm transition-opacity duration-500 ${i >= 9 ? "opacity-100" : "opacity-0"}`}
            >
              → 17:30 가능 · ₩70,000 · 2시간
            </p>
          </Node>
        </div>

        <Reveal className="mt-14">
          <p className="text-xl font-medium text-foreground sm:text-2xl">
            고객의 요청은 파트너가, 가능한 시간은 매장의 규칙으로.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function Node({ label, on, children }: { label: string; on: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`border-t bg-background p-6 transition-all duration-500 ${on ? "border-foreground/30 opacity-100" : "border-border opacity-40"}`}
    >
      <p className="eyebrow mb-4">{label}</p>
      {children}
    </div>
  );
}

function Arrow({ on }: { on: boolean }) {
  return (
    <div className="flex items-center justify-center py-1 lg:px-1">
      <span
        className={`block h-6 w-px origin-top transition-all duration-500 lg:h-px lg:w-8 lg:origin-left ${on ? "scale-100 bg-foreground" : "scale-0 bg-border"}`}
      />
    </div>
  );
}

/* ---------- 05 Benefits ---------- */

const benefits = [
  { a: "문의가 와도", b: "전화를 잡지 않아도 됩니다.", ui: "새 문의 · 젤네일 · 응대 완료" },
  {
    a: "예약 조건이 바뀌어도",
    b: "처음부터 다시 응대하지 않아도 됩니다.",
    ui: "조건 변경 · 제거 추가 · 시간 재조율",
  },
  {
    a: "고객이 시간을 찾는 동안",
    b: "원장님이 앱을 확인하지 않아도 됩니다.",
    ui: "가능 시간 3개 안내 · 17:30 선택",
  },
];

export function BenefitsSection() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <Reveal>
          <p className="eyebrow">For the owner</p>
          <h2 className="display-lg mt-5">원장님은 시술에 집중하세요.</h2>
        </Reveal>
        <div className="mt-16 space-y-20 sm:space-y-28">
          {benefits.map((b, k) => (
            <Benefit key={k} {...b} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Benefit({ a, b, ui }: { a: string; b: string; ui: string }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.5);
  return (
    <div ref={ref} className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
      <p
        className={`text-2xl sm:text-4xl leading-[1.25] font-semibold tracking-normal transition-all duration-700 ${inView ? "translate-y-0 opacity-100" : "translate-y-4 opacity-30"}`}
      >
        <span className="text-subtle">{a}</span>
        <br />
        <span className="text-foreground">{b}</span>
      </p>
      <span
        className={`inline-flex items-center gap-2 self-start rounded-md border border-border bg-card px-3.5 py-2 text-xs text-body transition-all delay-300 duration-700 sm:self-end ${inView ? "translate-x-0 opacity-100" : "translate-x-3 opacity-0"}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-brand" />
        {ui}
      </span>
    </div>
  );
}

/* ---------- 06 Smart Handoff ---------- */

export function HandoffSection() {
  const [ref, inView] = useInView<HTMLDivElement>(0.35);
  const [i] = useSequence(3, inView, 2200, 3000); // chat → summary → confirm
  const labels = ["CHAT", "SUMMARY", "CONFIRM"];
  return (
    <section className="border-t border-border">
      <div
        ref={ref}
        className="mx-auto grid max-w-6xl gap-16 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-2 lg:items-center"
      >
        <Reveal>
          <p className="eyebrow">Smart Handoff</p>
          <h2 className="display-lg mt-5">
            대화가 끝나면,
            <br />
            예약 내용만 확인하세요.
          </h2>
          <div className="mt-10 flex items-center gap-3 text-xs tracking-normal">
            {labels.map((l, k) => (
              <span key={l} className="flex items-center gap-3">
                <span className={k === i ? "text-foreground" : "text-subtle"}>{l}</span>
                {k < 2 ? <span className="h-px w-6 bg-border" /> : null}
              </span>
            ))}
          </div>
        </Reveal>

        <div className="relative mx-auto h-[340px] w-full max-w-[400px]">
          {/* chat */}
          <div
            className={`absolute inset-0 space-y-3 rounded-md border border-border bg-card p-6 transition-all duration-700 ${i === 0 ? "opacity-100" : "scale-[0.97] opacity-0"}`}
          >
            {[
              ["c", "토요일 제거 + 젤 가능할까요?"],
              ["a", "17:30 가능합니다. 성함을 알려주세요."],
              ["c", "김하늘이에요."],
              ["a", "정리해서 보여드릴게요."],
            ].map(([w, t], k) => (
              <p
                key={k}
                className={`w-fit max-w-[80%] rounded-md px-3.5 py-2 text-sm ${w === "c" ? "ml-auto bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
              >
                {t}
              </p>
            ))}
          </div>
          {/* summary / confirm */}
          <div
            className={`absolute inset-0 rounded-md border bg-card p-7 transition-all duration-700 ${i >= 1 ? "opacity-100" : "translate-y-3 opacity-0"} ${i === 2 ? "border-brand" : "border-border"}`}
          >
            <p className="eyebrow">예약 내용</p>
            <dl className="mt-5 space-y-3 text-sm">
              {[
                ["시술", "젤네일 + 제거"],
                ["날짜", "9/27 (토)"],
                ["시간", "17:30"],
                ["가격", "₩70,000"],
                ["고객명", "김하늘"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-border pb-2.5">
                  <dt className="text-subtle">{k}</dt>
                  <dd className="text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
            <div
              className={`mt-6 flex h-11 items-center justify-center rounded-md text-sm font-medium transition-colors duration-500 ${i === 2 ? "bg-brand text-brand-foreground" : "bg-primary text-primary-foreground"}`}
            >
              {i === 2 ? "원장님께 전달되었습니다" : "예약 내용 확인"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 07 Admin preview ---------- */

type S = "예약 완료" | "업무 파트너 조율 중" | "원장 확인 필요" | "조율 완료";
const timeline: { t: string; name: string; menu: string; s: S; next: S }[] = [
  { t: "10:00", name: "김○○", menu: "젤 네일", s: "예약 완료", next: "예약 완료" },
  { t: "13:00", name: "박○○", menu: "제거 + 젤", s: "업무 파트너 조율 중", next: "조율 완료" },
  { t: "15:30", name: "이○○", menu: "속눈썹 연장", s: "원장 확인 필요", next: "예약 완료" },
];

export function AdminPreviewSection() {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <Reveal>
          <p className="eyebrow">For business</p>
          <h2 className="display-lg mt-5">오늘 해야 할 일만 보여드립니다.</h2>
        </Reveal>
        <Reveal delay={100} className="mt-14">
          <div className="overflow-hidden border-t border-foreground">
            <div className="flex items-center justify-between border-b border-border px-6 py-3.5">
              <span className="text-xs tracking-normal text-subtle">OVERVIEW · 9월 27일</span>
              <span className="text-xs text-subtle">Good morning, 원장님.</span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
              {[
                ["오늘 예약", "6"],
                ["업무 파트너 조율 중", "2"],
                ["확인 필요", "1"],
              ].map(([k, v]) => (
                <div key={k} className="px-3 py-6 sm:px-6">
                  <p className="text-xs text-subtle">{k}</p>
                  <p className="mt-2 text-3xl font-semibold text-foreground tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <ul className="divide-y divide-border">
              {timeline.map((r, k) => {
                const s = hover === k ? r.next : r.s;
                return (
                  <li
                    key={r.t}
                    onMouseEnter={() => setHover(k)}
                    onMouseLeave={() => setHover(null)}
                    className="flex cursor-default flex-wrap items-center gap-3 px-3 py-4 sm:px-6 transition-colors hover:bg-background"
                  >
                    <span className="w-12 text-sm text-foreground tabular-nums">{r.t}</span>
                    <span className="flex-1 text-sm text-body">
                      {r.name} <span className="text-subtle">· {r.menu}</span>
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs whitespace-nowrap transition-colors duration-300 ${
                        s === "원장 확인 필요"
                          ? "border-foreground text-foreground"
                          : s === "조율 완료"
                            ? "border-brand/40 text-brand"
                            : "border-border text-body"
                      }`}
                    >
                      {s}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-4 text-xs text-subtle">
            항목에 마우스를 올리면 상태가 바뀌는 흐름을 볼 수 있어요.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 08 For who ---------- */

const verticals = [
  {
    name: "1인 네일샵",
    q: "제거 포함하면 얼마나 걸려요?",
    a: "제거 포함 약 2시간이에요. 오늘은 17:30이 가능합니다.",
  },
  {
    name: "1인 속눈썹샵",
    q: "리터치 가능한 시간이 있을까요?",
    a: "지난 시술 3주 이내라 리터치로 안내드려요. 내일 11:00 가능합니다.",
  },
  {
    name: "1인 에스테틱샵",
    q: "등 관리 받고 얼굴 관리도 같이 가능할까요?",
    a: "두 관리를 이어서 약 100분이에요. 토요일 14:00부터 가능합니다.",
  },
];

export function ForWhoSection() {
  const [v, setV] = useState(0);
  const cur = verticals[v] ?? verticals[0];
  if (!cur) return null;
  return (
    <section className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-14 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">Who is it for</p>
          <h2 className="display-lg mt-5 break-keep">
            예약 문의가 많은 <span className="whitespace-nowrap">1인 뷰티샵·1인 사업자</span>를
            위해.
          </h2>
          <div className="mt-10 flex flex-col">
            {verticals.map((x, k) => (
              <Button
                variant="plain"
                key={x.name}
                type="button"
                onMouseEnter={() => setV(k)}
                onFocus={() => setV(k)}
                onClick={() => setV(k)}
                className={`flex h-auto items-center justify-between rounded-none border-b border-input px-0 py-5 text-left text-2xl font-medium transition-colors ${k === v ? "text-foreground" : "text-subtle"}`}
              >
                <span className="whitespace-nowrap">{x.name}</span>
                <span
                  className={`h-2 w-2 rounded-full bg-brand transition-opacity ${k === v ? "opacity-100" : "opacity-0"}`}
                />
              </Button>
            ))}
          </div>
        </Reveal>
        <div className="flex items-center">
          <div key={v} className="fade-swap w-full space-y-4 border-t border-foreground py-7">
            <p className="eyebrow">업종별 규칙을 이해합니다</p>
            <p className="ml-auto w-fit max-w-[85%] rounded-md rounded-br-none bg-primary px-4 py-3 text-[0.9375rem] text-primary-foreground">
              {cur.q}
            </p>
            <p className="w-fit max-w-[85%] rounded-md rounded-bl-none bg-secondary px-4 py-3 text-[0.9375rem] leading-[1.65] text-foreground">
              {cur.a}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
