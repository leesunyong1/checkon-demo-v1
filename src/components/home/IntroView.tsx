"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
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

const getStaticSrc = (img: unknown): string => {
  if (typeof img === "string") return img;
  if (img && typeof img === "object" && "src" in img) return (img as { src: string }).src;
  return "";
};

const industries: Industry[] = [
  {
    key: "hair",
    label: "1인 헤어샵",
    image: getStaticSrc(introHair),
    status: "시술 중",
    booking: "16:00 커트 & 다운펌 예약 완료",
  },
  {
    key: "nail",
    label: "네일샵",
    image: getStaticSrc(introNail),
    status: "시술 중",
    booking: "14:30 젤 제거 + 아트 예약 완료",
  },
  {
    key: "esthetic",
    label: "에스테틱",
    image: getStaticSrc(introEsthetic),
    status: "관리 중",
    booking: "11:00 윤곽 케어 예약 완료",
  },
  {
    key: "pt",
    label: "개인 PT",
    image: getStaticSrc(introPt),
    status: "수업 중",
    booking: "다음 주 화·목 저녁 타임 확정",
  },
];

const lines = ["시술에 집중하는 동안,", "예약은 끝나 있습니다."];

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
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-hidden bg-[#fafafa] text-[#111111] [color-scheme:light]">
      {/* Full-bleed background: active industry photo, crossfading */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={
          reduced
            ? undefined
            : {
                transform: `translate3d(${parallax.x * -10}px, ${parallax.y * -6}px, 0) scale(1.04)`,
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
        <div className="absolute inset-0 bg-gradient-to-b from-[#fafafa]/75 via-[#fafafa]/45 to-[#fafafa]/90" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#fafafa]/80 via-[#fafafa]/35 to-transparent" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        {onEnter ? (
          <Button
            variant="plain"
            onClick={onEnter}
            aria-label="CheckOn 홈"
            className="flex items-center gap-1.5 p-0 hover:opacity-80 transition-opacity"
          >
            <LogoMark className="h-6.5 w-6.5" />
            <span className="text-base font-bold tracking-tight text-foreground">
              Check<span className="text-[#10B981]">On</span>
            </span>
          </Button>
        ) : (
          <Link href="/" aria-label="CheckOn 홈" className="flex items-center gap-1.5">
            <LogoMark className="h-6.5 w-6.5" />
            <span className="text-base font-bold tracking-tight text-foreground">
              Check<span className="text-[#10B981]">On</span>
            </span>
          </Link>
        )}
      </header>

      {/* Main content: Responsive Grid Layout for Mobile / Tablet / PC */}
      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-5 py-6 sm:px-8 sm:py-10 lg:py-12">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10 xl:gap-14">
          {/* Left Column: Copy & Actions */}
          <div className="flex flex-col justify-center lg:col-span-5 xl:col-span-5">
            {/* Tag Badge */}
            <div>
              <p
                className={`inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-background/80 px-3.5 py-1 text-xs font-semibold tracking-normal text-foreground shadow-2xs backdrop-blur-xs ${
                  ready ? "intro-rise" : "opacity-0"
                }`}
                style={{ animationDelay: "0.1s" }}
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-brand opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
                </span>
                <span className="whitespace-nowrap">
                  <strong className="font-bold">1인 매장·1인 사업자</strong>를 위한 실시간 예약
                  자동화
                </span>
              </p>
            </div>

            {/* Headline with clean wrap and safe overflow */}
            <h1 className="mt-5 text-[2rem] sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-[#111111] leading-[1.22] break-keep">
              {lines.map((line, i) => (
                <span key={line} className="block overflow-hidden pb-1">
                  <span
                    className={`block ${ready ? "intro-line" : "translate-y-full"}`}
                    style={{ animationDelay: `${0.25 + i * 0.18}s` }}
                  >
                    {line}
                  </span>
                </span>
              ))}
            </h1>

            {/* Description */}
            <p
              className={`mt-4 sm:mt-5 max-w-lg text-base sm:text-lg leading-[1.75] text-[#374151] break-keep ${
                ready ? "intro-rise" : "opacity-0"
              }`}
              style={{ animationDelay: "0.85s" }}
            >
              대답만 하는 챗봇이 아니라,
              <br className="hidden sm:inline" /> 매장 규칙에 맞춰 예약 조건을 조율하고 끝내는
              파트너.
            </p>

            {/* CTA Buttons */}
            <div
              className={`mt-8 sm:mt-10 flex flex-col gap-3 sm:flex-row sm:items-center ${
                ready ? "intro-rise" : "opacity-0"
              }`}
              style={{ animationDelay: "1.05s" }}
            >
              {onEnter ? (
                <Button
                  variant="plain"
                  onClick={onEnter}
                  className="inline-flex h-12 sm:h-13 w-full sm:w-auto items-center justify-center rounded-full bg-[#111111] px-8 text-[0.9375rem] font-medium text-white transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black hover:text-white shadow-sm hover:shadow-md"
                >
                  CheckOn 둘러보기
                </Button>
              ) : (
                <Link
                  href="/"
                  className="inline-flex h-12 sm:h-13 w-full sm:w-auto items-center justify-center rounded-full bg-[#111111] px-8 text-[0.9375rem] font-medium text-white transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-black hover:text-white shadow-sm hover:shadow-md"
                >
                  CheckOn 둘러보기
                </Link>
              )}

              <Link
                href="/experience"
                onClick={() => {
                  try {
                    localStorage.setItem("checkon_intro_seen", "true");
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex h-12 sm:h-13 w-full sm:w-auto items-center justify-center rounded-full border border-emerald-600/40 bg-emerald-50 px-8 text-[0.9375rem] font-semibold text-emerald-800 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-emerald-600 hover:text-white hover:border-emerald-600 shadow-2xs hover:shadow-md"
              >
                파트너 예약 체험하기 →
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive Industry Deck (Expanded Width & Height) */}
          <div
            className={`w-full lg:col-span-7 xl:col-span-7 ${ready ? "intro-rise" : "opacity-0"}`}
            style={{ animationDelay: "0.6s" }}
          >
            <div className="rounded-3xl border border-white/70 bg-white/75 p-5 sm:p-7 lg:p-8 shadow-lg backdrop-blur-md">
              <div className="mb-4 sm:mb-5 flex items-center justify-between">
                <p className="text-sm sm:text-base font-bold text-[#111111]">실제 매장 적용 사례</p>
                <span className="text-xs sm:text-[0.8125rem] font-semibold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/80 shadow-2xs">
                  {current.label} 시뮬레이션
                </span>
              </div>

              {/* Cards Deck */}
              <div className="flex gap-2.5 sm:gap-3.5 lg:gap-4">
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
                      className={`group relative min-w-0 overflow-hidden rounded-2xl p-0 text-left transition-all duration-500 ease-out ${
                        isActive ? "flex-[4] sm:flex-[4.2]" : "flex-[1.2]"
                      } h-64 sm:h-80 lg:h-[420px]`}
                    >
                      <img
                        src={
                          typeof ind.image === "string"
                            ? ind.image
                            : (ind.image as { src: string }).src
                        }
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
                            ? "bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                            : "bg-black/40 group-hover:bg-black/25"
                        }`}
                      />

                      {/* Top Label Tag */}
                      <span
                        className={`absolute left-3 top-3 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs sm:text-[0.8125rem] font-bold transition-all duration-300 ${
                          isActive
                            ? "bg-white text-[#111111] shadow-2xs"
                            : "bg-black/55 text-white/95 backdrop-blur-xs"
                        }`}
                      >
                        {ind.label}
                      </span>

                      {/* Live Booking Badge on Active Card */}
                      <span
                        className={`absolute inset-x-3 bottom-3 rounded-xl bg-white/95 p-3 sm:p-4 shadow-lg backdrop-blur-md transition-all duration-500 ${
                          isActive
                            ? "translate-y-0 opacity-100"
                            : "translate-y-4 opacity-0 pointer-events-none"
                        }`}
                      >
                        <span className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-700">
                          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                          {ind.status}
                        </span>
                        <span className="mt-1.5 block text-xs sm:text-sm font-semibold leading-snug text-[#111111] break-keep">
                          {ind.booking}
                        </span>
                      </span>
                    </Button>
                  );
                })}
              </div>

              {/* Progress dots & Active label */}
              <div className="mt-4 sm:mt-5 flex items-center gap-2 pt-1">
                {industries.map((ind, i) => (
                  <Button
                    variant="plain"
                    key={ind.key}
                    type="button"
                    aria-label={`${ind.label} 보기`}
                    onClick={() => setActive(i)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      i === active ? "w-8 bg-[#111111]" : "w-2 bg-zinc-300 hover:bg-zinc-400"
                    }`}
                  />
                ))}
                <span className="ml-auto text-xs sm:text-sm font-medium text-[#6B7280]">
                  카드를 터치하거나 마우스를 올려보세요
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Footer Info */}
      <footer
        className={`relative z-10 px-5 pb-6 pt-2 text-center sm:px-8 ${
          ready ? "intro-rise" : "opacity-0"
        }`}
        style={{ animationDelay: "1.3s" }}
      >
        <p className="text-xs text-[#6B7280] break-keep">
          <span className="whitespace-nowrap">1인 헤어</span> ·{" "}
          <span className="whitespace-nowrap">네일</span> ·{" "}
          <span className="whitespace-nowrap">에스테틱</span> ·{" "}
          <span className="whitespace-nowrap">개인 PT</span> —{" "}
          <span className="whitespace-nowrap">1인 사업자 및 혼자 운영하는</span>{" "}
          <span className="whitespace-nowrap">모든 매장을 위한 자동화 파트너</span>
        </p>
        <p className="mt-1 text-[0.6875rem] text-[#9CA3AF]">© 2026 CheckOn · 대표 이선용</p>
      </footer>
    </div>
  );
}
