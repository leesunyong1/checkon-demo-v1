import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { formatPrice, type Shop } from "@/lib/demo-data";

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

export function BookingFlow({ shop }: { shop: Shop }) {
  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState<(typeof services)[number] | null>(null);
  const [removal, setRemoval] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bubbles, setBubbles] = useState<Bubble[]>([
    { from: "ai", text: `안녕하세요, ${shop.name}입니다. 원하시는 시술을 편하게 말씀해주세요.` },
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
      <header className="sticky top-0 z-10 border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-[440px] items-center justify-between px-5 sm:px-6">
          <span className="text-[0.9375rem] font-semibold tracking-normal text-foreground">
            {shop.name.toUpperCase()}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            업무 파트너
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col px-5 sm:px-6">
        <div className="flex-1 space-y-5 py-8 sm:py-10">
          {bubbles.map((b, i) => (
            <div key={i} className={b.from === "ai" ? "" : "flex justify-end"}>
              {b.from === "ai" ? (
                <p className="bubble-in w-fit max-w-[85%] rounded-md rounded-bl-none bg-secondary px-4 py-3 text-base leading-[1.6] text-foreground">
                  {b.text}
                </p>
              ) : (
                <p className="bubble-in max-w-[85%] rounded-md rounded-br-none bg-primary px-4 py-3 text-base leading-[1.6] text-primary-foreground">
                  {b.text}
                </p>
              )}
            </div>
          ))}

          {step === "summary" || step === "confirmed" ? (
            <div className="pt-4">
              <div className="border-t border-foreground py-6 sm:py-7">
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
                    원장님께 예약 확인을 요청했습니다. 확인되면 {name}님께 안내 메시지를
                    보내드릴게요.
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
              onPick={(name) => {
                const selected = services.find((s) => s.name === name);
                if (selected) pickService(selected);
              }}
            />
          ) : null}
          {step === "date" ? <Options options={dates} onPick={pickDate} /> : null}
          {step === "time" && date ? (
            <Options options={timesByDate[date] ?? []} onPick={pickTime} />
          ) : null}

          {step === "summary" ? (
            <form
              className="sheet-up space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim() && phone.trim()) setStep("confirmed");
              }}
            >
              <p className="text-sm text-body">예약자 정보를 남겨주시면 원장님께 전달할게요.</p>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="이름"
                className="h-12 w-full rounded-none border-0 border-b border-input bg-background px-0 text-base text-foreground outline-none placeholder:text-subtle focus:border-foreground"
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                placeholder="연락처"
                className="h-12 w-full rounded-none border-0 border-b border-input bg-background px-0 text-base text-foreground outline-none placeholder:text-subtle focus:border-foreground"
              />
              <Button
                variant="plain"
                type="submit"
                disabled={!name.trim() || !phone.trim()}
                className="h-14 w-full rounded-md bg-primary text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                예약 내용 확인
              </Button>
            </form>
          ) : null}

          {step === "confirmed" ? (
            <Button
              variant="plain"
              type="button"
              onClick={() => window.location.reload()}
              className="flex h-14 w-full items-center justify-center rounded-md border border-input text-[0.9375rem] font-medium text-foreground"
            >
              처음으로
            </Button>
          ) : null}

          {step !== "summary" && step !== "confirmed" ? (
            <>
              <div className="mt-4 flex gap-2 overflow-x-auto">
                {[
                  [
                    "빠른 예약",
                    "가장 빠른 시간은 9월 30일 오후 3:00이에요. 위에서 시술을 골라주세요.",
                  ],
                  [
                    "가격 문의",
                    "젤 네일 60,000원, 속눈썹 55,000원, 에스테틱 80,000원이에요. 제거는 10,000원 추가됩니다.",
                  ],
                  ["매장 위치", "매장 위치는 예약이 정리되면 안내 메시지로 함께 보내드릴게요."],
                ].map(([q, a]) => (
                  <Button
                    variant="plain"
                    key={q}
                    type="button"
                    onClick={() =>
                      say({ from: "customer", text: q ?? "" }, { from: "ai", text: a ?? "" })
                    }
                    className="h-9 shrink-0 rounded-none border-0 border-b border-input bg-background px-4 text-sm text-body transition-colors hover:border-foreground"
                  >
                    {q}
                  </Button>
                ))}
              </div>
              <div className="mt-3 flex items-end gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") sendFreeText();
                  }}
                  placeholder="원하시는 내용을 편하게 적어주세요"
                  className="h-13 min-h-[3.25rem] flex-1 rounded-none border-0 border-b border-input bg-background px-0 text-[0.9375rem] text-foreground outline-none placeholder:text-subtle focus:border-foreground"
                />
                <Button
                  variant="plain"
                  type="button"
                  onClick={sendFreeText}
                  className="h-13 min-h-[3.25rem] rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground"
                >
                  보내기
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </main>
      <p className="pb-6 text-center text-[0.6875rem] tracking-normal text-subtle">
        Powered by CheckOn
      </p>
    </div>
  );
}

function Options({ options, onPick }: { options: string[]; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((o) => (
        <Button
          variant="plain"
          key={o}
          type="button"
          onClick={() => onPick(o)}
          className="h-13 min-h-[3.25rem] min-w-0 flex-1 rounded-none border-0 border-b border-input bg-background px-3 text-[0.9375rem] font-medium text-foreground transition-colors hover:border-foreground"
        >
          {o}
        </Button>
      ))}
    </div>
  );
}
