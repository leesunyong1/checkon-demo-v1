import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Call2Me — 편하게 말하면 예약이 끝나요" },
      {
        name: "description",
        content:
          "원하시는 시술과 날짜를 말씀해주시면 예약 가능한 시간까지 Call2Me가 안내해드립니다.",
      },
      { property: "og:title", content: "Call2Me — 편하게 말하면 예약이 끝나요" },
      {
        property: "og:description",
        content: "원하시는 시술과 날짜를 말씀해주시면 예약 가능한 시간까지 안내해드립니다.",
      },
    ],
  }),
  component: Home,
});

const steps = [
  {
    n: "01",
    title: "편하게 말씀하기",
    body: "하고 싶은 시술을 문장 그대로 적어주세요. 정해진 양식은 없습니다.",
  },
  {
    n: "02",
    title: "가능한 시간 안내",
    body: "시술 시간과 가게 사정을 반영해 실제로 가능한 시간만 알려드립니다.",
  },
  {
    n: "03",
    title: "내용 확인",
    body: "조율된 예약 내용을 한 번만 확인하면 끝입니다.",
  },
];

function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-5 pt-20 pb-24 sm:px-8 sm:pt-32 sm:pb-32">
          <p className="eyebrow">예약 안내</p>
          <h1 className="display-xl mt-6 max-w-2xl">
            예약하고 싶은 내용을
            <br />
            편하게 말씀해주세요.
          </h1>
          <p className="mt-7 max-w-md text-base leading-[1.85] text-body sm:text-lg">
            원하시는 시술과 날짜를 알려주시면
            <br className="hidden sm:block" /> 예약 가능한 시간까지 안내해드릴게요.
          </p>
          <div className="mt-11">
            <Link
              to="/booking"
              className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-8 text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              예약 시작하기
            </Link>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28">
            <h2 className="display-lg max-w-lg">예약은 세 마디면 끝납니다.</h2>
            <div className="mt-14 grid gap-12 sm:grid-cols-3 sm:gap-10">
              {steps.map((s) => (
                <div key={s.n}>
                  <p className="text-xs tracking-[0.18em] text-brand">{s.n}</p>
                  <h3 className="mt-4 text-lg font-medium">{s.title}</h3>
                  <p className="mt-3 text-sm leading-[1.8] text-body">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28">
            <div className="grid gap-12 sm:grid-cols-[1fr_1fr] sm:gap-16">
              <div>
                <p className="eyebrow">Call2Me</p>
                <h2 className="display-lg mt-5">
                  대답하는 AI가 아니라,
                  <br />
                  예약 업무를 끝내는 AI.
                </h2>
              </div>
              <div className="space-y-6 text-base leading-[1.9] text-body">
                <p>
                  전화를 받지 못한 사이에도 고객 문의는 계속 들어옵니다. Call2Me는 문의를 받고,
                  시술 조건을 확인하고, 가능한 시간을 조율해 예약 직전까지 정리해둡니다.
                </p>
                <p>원장님은 정리된 내용을 확인만 하시면 됩니다.</p>
                <Link
                  to="/guide"
                  className="inline-block border-b border-foreground pb-0.5 text-sm text-foreground"
                >
                  이용안내 보기
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
