import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { formatPrice } from "@/lib/demo-data";

export const Route = createFileRoute("/booking")({
  head: () => ({
    meta: [
      { title: "예약하기 — Call2Me" },
      {
        name: "description",
        content: "원하는 시술과 날짜를 말씀해주시면 예약 가능한 시간을 안내해드립니다.",
      },
      { property: "og:title", content: "예약하기 — Call2Me" },
      {
        property: "og:description",
        content: "원하는 시술과 날짜를 말씀해주시면 예약 가능한 시간을 안내해드립니다.",
      },
    ],
  }),
  component: Booking,
});

type Bubble = { from: "ai" | "customer"; text: string };

type Step = "service" | "date" | "time" | "summary" | "confirmed";

const services = [
  { name: "젤 네일", price: 60000, minutes: 90 },
  { name: "속눈썹", price: 55000, minutes: 90 },
  { name: "에스테틱", price: 80000, minutes: 60 },
];

const dates = ["9월 30일", "10월 1일"];
const timesByDate: Record<string, string[]> = {
  "9월 30일": ["오후 3:00", "오후 5:30"],
  "10월 1일": ["오전 11:00", "오후 2:00", "오후 6:30"],
};

function Booking() {
  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState<(typeof services)[number] | null>(null);
  const [removal, setRemoval] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [bubbles, setBubbles] = useState<Bubble[]>([
    { from: "ai", text: "안녕하세요. 어떤 시술을 원하시나요?" },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [bubbles, step]);

  const say = (...items: Bubble[]) => setBubbles((prev) => [...prev, ...items]);

  const pickService = (s: (typeof services)[number]) => {
    setService(s);
    say(
      { from: "customer", text: s.name },
      {
        from: "ai",
        text: `${s.name}으로 안내해드릴게요. 원하시는 날짜가 있으실까요?`,
      },
    );
    setStep("date");
  };

  const pickDate = (d: string) => {
    setDate(d);
    const list = timesByDate[d] ?? [];
    say(
      { from: "customer", text: d },
      { from: "ai", text: `${d}에는 ${list.join(" / ")}이 가능합니다.` },
    );
    setStep("time");
  };

  const pickTime = (t: string) => {
    setTime(t);
    say(
      { from: "customer", text: t },
      { from: "ai", text: "대화에서 정리된 예약 내용이에요. 확인해주세요." },
    );
    setStep("summary");
  };

  const sendFreeText = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    const wantsRemoval = /제거|리무브/.test(text);
    if (wantsRemoval && service) {
      setRemoval(true);
      say(
        { from: "customer", text },
        {
          from: "ai",
          text: `좋아요. 제거 후 ${service.name} 예약으로 안내해드릴게요.`,
        },
      );
      return;
    }
    say(
      { from: "customer", text },
      {
        from: "ai",
        text: "네, 메모해두었어요. 아래에서 원하시는 항목을 골라주시면 이어서 안내해드릴게요.",
      },
    );
  };

  const totalPrice = (service?.price ?? 0) + (removal ? 10000 : 0);
  const totalMinutes = (service?.minutes ?? 0) + (removal ? 30 : 0);
  const menuLabel = service ? (removal ? `제거 + ${service.name}` : service.name) : "";
  const time24 = time?.replace("오후 ", "").replace("오전 ", "") ?? "";
  const summaryTime = time
    ? time.startsWith("오후") && !time.startsWith("오후 12")
      ? `${Number(time24.split(":")[0]) + 12}:${time24.split(":")[1]}`
      : time24
    : "";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-[2px]">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <Link to="/guide" className="text-sm text-subtle hover:text-foreground">
            이용안내
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 sm:px-6">
        <div className="flex-1 space-y-5 py-8 sm:py-10">
          {bubbles.map((b, i) => (
            <div key={i} className={b.from === "ai" ? "" : "flex justify-end"}>
              {b.from === "ai" ? (
                <div className="max-w-[85%]">
                  <p className="mb-1.5 text-[0.6875rem] tracking-[0.16em] text-subtle">CALL2ME</p>
                  <p className="text-[1.0625rem] leading-[1.75] text-foreground">{b.text}</p>
                </div>
              ) : (
                <p className="max-w-[85%] rounded-lg bg-card px-4 py-3 text-[0.9375rem] leading-[1.7] text-body">
                  {b.text}
                </p>
              )}
            </div>
          ))}

          {step === "summary" || step === "confirmed" ? (
            <div className="pt-4">
              <div className="rounded-lg border border-border bg-card p-6 sm:p-7">
                <p className="eyebrow">예약 내용</p>
                <p className="mt-4 text-2xl font-semibold text-foreground">{menuLabel}</p>
                <dl className="mt-6 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-subtle">날짜</dt>
                    <dd className="text-foreground">
                      {date} {summaryTime}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-subtle">소요 시간</dt>
                    <dd className="text-foreground">{totalMinutes}분</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-subtle">금액</dt>
                    <dd className="text-foreground">{formatPrice(totalPrice)}</dd>
                  </div>
                </dl>
                {step === "confirmed" ? (
                  <p className="mt-7 border-t border-border pt-5 text-sm leading-[1.8] text-brand">
                    확인되었습니다. 원장님 확인 후 안내 메시지를 보내드릴게요.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div ref={endRef} />
        </div>

        <div className="sticky bottom-0 -mx-5 border-t border-border bg-background px-5 pt-5 pb-7 sm:-mx-6 sm:px-6">
          {step === "service" ? (
            <Options
              options={services.map((s) => s.name)}
              onPick={(name) => pickService(services.find((s) => s.name === name)!)}
            />
          ) : null}
          {step === "date" ? <Options options={dates} onPick={pickDate} /> : null}
          {step === "time" && date ? (
            <Options options={timesByDate[date] ?? []} onPick={pickTime} />
          ) : null}

          {step === "summary" ? (
            <button
              type="button"
              onClick={() => setStep("confirmed")}
              className="h-14 w-full rounded-md bg-primary text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              예약 내용 확인
            </button>
          ) : null}

          {step === "confirmed" ? (
            <Link
              to="/"
              className="flex h-14 w-full items-center justify-center rounded-md border border-input text-[0.9375rem] font-medium text-foreground"
            >
              처음으로
            </Link>
          ) : null}

          {step !== "summary" && step !== "confirmed" ? (
            <div className="mt-4 flex items-end gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendFreeText();
                }}
                placeholder="원하시는 내용을 편하게 적어주세요"
                className="h-13 min-h-[3.25rem] flex-1 rounded-md border border-input bg-card px-4 text-[0.9375rem] text-foreground outline-none placeholder:text-subtle focus:border-ring"
              />
              <button
                type="button"
                onClick={sendFreeText}
                className="h-13 min-h-[3.25rem] rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground"
              >
                보내기
              </button>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

function Options({ options, onPick }: { options: string[]; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onPick(o)}
          className="h-13 min-h-[3.25rem] flex-1 rounded-md border border-input bg-card px-5 text-[0.9375rem] font-medium text-foreground transition-colors hover:border-foreground"
        >
          {o}
        </button>
      ))}
    </div>
  );
}
