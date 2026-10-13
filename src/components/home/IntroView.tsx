import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import introHair from "@/assets/intro-hair.jpg";
import introNail from "@/assets/intro-nail.jpg";
import introEsthetic from "@/assets/intro-esthetic.jpg";
import introPt from "@/assets/intro-pt.jpg";
import { LogoMark } from "@/components/Logo";
import { usePrefersReducedMotion } from "@/components/home/motion";

type Industry = {
  key: string;
  label: string;
  image: string;
  status: string;
  booking: string;
};

const industries: Industry[] = [
  {
    key: "hair",
    label: "1인 헤어샵",
    image: introHair,
    status: "시술 중",
    booking: "16:00 커트 & 다운펌 예약 조율 완료",
  },
  {
    key: "nail",
    label: "네일샵",
    image: introNail,
    status: "시술 중",
    booking: "14:30 젤 제거 + 아트 예약 완료",
  },
  {
    key: "esthetic",
    label: "에스테틱",
    image: introEsthetic,
    status: "관리 중",
    booking: "11:00 프리미엄 윤곽 케어 예약 완료",
  },
  {
    key: "pt",
    label: "개인 PT",
    image: introPt,
    status: "수업 중",
    booking: "다음 주 화·목 저녁 타임 확정",
  },
];

const lines = ["시술에 집중하는 동안,", "예약은", "끝나 있습니다."];

interface IntroViewProps {
  onEnter?: () => void;
}

export function IntroView({ onEnter }: IntroViewProps) {
  const reduced = usePrefersReducedMotion();
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const frame = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  // Auto-rotate industries when user isn't interacting
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setActive((a) => (a + 1) % industries.length), 4200);
    return () => clearInterval(id);
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * 2;
        const y = (e.clientY / window.innerHeight - 0.5) * 2;
        setParallax({ x, y });
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame.current);
    };
  }, [reduced]);

  const current = industries[active] ?? industries[0];
  if (!current) return null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      {/* Full-bleed background: active industry photo, crossfading */}
      <div
        className="pointer-events-none absolute inset-0"
        style={
          reduced
            ? undefined
            : {
                transform: `translate3d(${parallax.x * -12}px, ${parallax.y * -8}px, 0) scale(1.05)`,
                transition: "transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1)",
              }
        }
      >
        {industries.map((ind, i) => (
          <img
            key={ind.key}
            src={ind.image}
            alt=""
            width={1024}
            height={1280}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              i === active ? "opacity-100" : "opacity-0"
            } ${reduced ? "" : "intro-drift"}`}
          />
        ))}
        {/* Readability veil — light, keeps photos clearly visible */}
        <div className="absolute inset-0 bg-gradient-to-b from-background/55 via-background/35 to-background/85" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/60 via-transparent to-transparent" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        {onEnter ? (
          <Button
            variant="plain"
            onClick={onEnter}
            aria-label="Call2Me 홈"
            className="flex items-center gap-2.5 p-0 hover:opacity-80"
          >
            <LogoMark className="h-6 w-6" />
            <span className="text-sm font-semibold tracking-normal text-foreground">CALL2ME</span>
          </Button>
        ) : (
          <Link to="/" aria-label="Call2Me 홈" className="flex items-center gap-2.5">
            <LogoMark className="h-6 w-6" />
            <span className="text-sm font-semibold tracking-normal text-foreground">CALL2ME</span>
          </Link>
        )}

        {onEnter ? (
          <Button
            variant="plain"
            onClick={onEnter}
            className="text-[0.8125rem] text-subtle transition-colors hover:text-foreground"
          >
            건너뛰기
          </Button>
        ) : (
          <Link
            to="/"
            className="text-[0.8125rem] text-subtle transition-colors hover:text-foreground"
          >
            건너뛰기
          </Link>
        )}
      </header>

      {/* Main: copy left, interactive deck right */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-12 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:gap-16">
        {/* Copy */}
        <div className="max-w-xl">
          <p
            className={`inline-flex items-center gap-2 border-b border-foreground/20 py-2 text-[0.75rem] font-medium tracking-normal text-foreground ${ready ? "intro-rise" : "opacity-0"}`}
            style={{ animationDelay: "0.1s" }}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-brand opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
            </span>
            1인 매장을 위한 실시간 예약 자동화
          </p>
          <h1 className="display-xl mt-7">
            {lines.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.12em]">
                <span
                  className={`block ${ready ? "intro-line" : "translate-y-full"}`}
                  style={{ animationDelay: `${0.25 + i * 0.16}s` }}
                >
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <p
            className={`mt-7 max-w-sm text-base leading-[1.85] text-body ${ready ? "intro-rise" : "opacity-0"}`}
            style={{ animationDelay: "0.85s" }}
          >
            대답만 하는 것이 아니라,
            <br />
            예약 업무를 끝내는 파트너.
          </p>
          <div
            className={`mt-10 flex flex-col gap-3 sm:flex-row ${ready ? "intro-rise" : "opacity-0"}`}
            style={{ animationDelay: "1.05s" }}
          >
            {onEnter ? (
              <Button
                variant="plain"
                onClick={onEnter}
                className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-8 py-3.5 text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Call2Me 시작하기
              </Button>
            ) : (
              <Link
                to="/"
                className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-8 py-3.5 text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Call2Me 시작하기
              </Link>
            )}
            <Link
              to="/about"
              className="inline-flex h-14 items-center justify-center rounded-md border border-foreground/20 bg-card/70 px-8 py-3.5 text-[0.9375rem] font-medium text-foreground transition-colors hover:border-foreground"
            >
              서비스 소개
            </Link>
          </div>
        </div>

        {/* Interactive industry deck */}
        <div
          className={`w-full max-w-md lg:flex-1 ${ready ? "intro-rise" : "opacity-0"}`}
          style={{ animationDelay: "0.6s" }}
        >
          <p className="mb-3 text-[0.75rem] font-medium tracking-normal text-subtle">
            이런 샵에서 쓰고 있어요
          </p>
          <div className="flex gap-2.5">
            {industries.map((ind, i) => {
              const isActive = i === active;
              return (
                <Button
                  variant="plain"
                  key={ind.key}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  aria-pressed={isActive}
                  className={`group relative min-w-0 overflow-hidden rounded-md p-0 text-left transition-all duration-500 ease-out ${
                    isActive ? "flex-[3.2]" : "flex-[1]"
                  } h-64 sm:h-80`}
                >
                  <img
                    src={ind.image}
                    alt={ind.label}
                    width={1024}
                    height={1280}
                    loading="lazy"
                    className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ${
                      isActive && !reduced ? "scale-105" : "scale-100"
                    }`}
                  />
                  <div
                    className={`absolute inset-0 transition-colors duration-500 ${
                      isActive
                        ? "bg-gradient-to-t from-foreground/55 via-foreground/10 to-transparent"
                        : "bg-foreground/25 group-hover:bg-foreground/15"
                    }`}
                  />
                  {/* Label */}
                  <span
                    className={`absolute left-3 top-3 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors duration-500 ${
                      isActive ? "bg-card/90 text-foreground" : "bg-foreground/30 text-background"
                    }`}
                  >
                    {ind.label}
                  </span>
                  {/* Live booking badge on active card */}
                  <span
                    className={`absolute inset-x-3 bottom-3 rounded-lg bg-card/90 p-3 transition-all duration-500 ${
                      isActive ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-brand">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                      {ind.status}
                    </span>
                    <span className="mt-1 block text-[0.8125rem] font-medium leading-snug text-foreground">
                      {ind.booking}
                    </span>
                  </span>
                </Button>
              );
            })}
          </div>
          {/* Progress dots */}
          <div className="mt-4 flex items-center gap-1.5">
            {industries.map((ind, i) => (
              <Button
                variant="plain"
                key={ind.key}
                type="button"
                aria-label={`${ind.label} 보기`}
                onClick={() => setActive(i)}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === active
                    ? "w-6 bg-foreground"
                    : "w-1.5 bg-foreground/25 hover:bg-foreground/40"
                }`}
              />
            ))}
            <span className="ml-auto text-[0.75rem] text-subtle">
              {current.label} · 지금 처리 중
            </span>
          </div>
        </div>
      </main>

      {/* Bottom hint */}
      <footer
        className={`relative z-10 pb-8 text-center ${ready ? "intro-rise" : "opacity-0"}`}
        style={{ animationDelay: "1.3s" }}
      >
        <p className="text-xs tracking-normal text-subtle">
          1인 헤어 · 네일 · 에스테틱 · 개인 PT — 혼자 운영하는 모든 예약제 매장을 위해
        </p>
        <p className="mt-2 text-[0.6875rem] text-subtle">Call2Me · 이선용</p>
      </footer>
    </div>
  );
}
