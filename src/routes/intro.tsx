import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import introShop from "@/assets/intro-shop.jpg";
import { LogoMark } from "@/components/Logo";
import { usePrefersReducedMotion } from "@/components/home/motion";

const title = "Call2Me — 1인샵을 위한 예약 AI";
const desc =
  "시술에 집중하는 동안, 예약은 Call2Me가 끝냅니다. 1인 네일·속눈썹·에스테틱샵을 위한 예약 서비스.";

export const Route = createFileRoute("/intro")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntroPage,
});

const lines = ["시술에 집중하는 동안,", "예약은", "끝나 있습니다."];

function IntroPage() {
  const reduced = usePrefersReducedMotion();
  const [ready, setReady] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const frame = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 80);
    return () => clearTimeout(t);
  }, []);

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

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      {/* Background: shop photo, dimmed, slow Ken Burns drift + mouse parallax */}
      <div
        className="pointer-events-none absolute inset-0"
        style={
          reduced
            ? undefined
            : {
                transform: `translate3d(${parallax.x * -14}px, ${parallax.y * -10}px, 0) scale(1.06)`,
                transition: "transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1)",
              }
        }
      >
        <img
          src={introShop}
          alt=""
          width={1920}
          height={1280}
          className={`h-full w-full object-cover opacity-[0.22] ${reduced ? "" : "intro-drift"}`}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
      </div>

      {/* Floating brand dot */}
      <div
        className="pointer-events-none absolute right-[12%] top-[22%] hidden h-2.5 w-2.5 rounded-full bg-brand sm:block"
        style={
          reduced
            ? undefined
            : {
                transform: `translate3d(${parallax.x * 22}px, ${parallax.y * 16}px, 0)`,
                transition: "transform 0.5s ease-out",
              }
        }
      />

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" aria-label="Call2Me 홈" className="flex items-center gap-2.5">
          <LogoMark className="h-6 w-6" />
          <span className="text-sm font-semibold tracking-tight text-foreground">CALL2ME</span>
        </Link>
        <Link
          to="/"
          className="text-[0.8125rem] text-subtle transition-colors hover:text-foreground"
        >
          건너뛰기
        </Link>
      </header>

      {/* Center copy */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 text-center">
        <p
          className={`eyebrow ${ready ? "intro-rise" : "opacity-0"}`}
          style={{ animationDelay: "0.1s" }}
        >
          For one-person shops
        </p>
        <h1 className="display-xl mt-8">
          {lines.map((line, i) => (
            <span key={line} className="block overflow-hidden">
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
          className={`mt-8 max-w-sm text-base leading-[1.85] text-body ${ready ? "intro-rise" : "opacity-0"}`}
          style={{ animationDelay: "0.85s" }}
        >
          대답하는 AI가 아니라,
          <br />
          예약 업무를 끝내는 AI.
        </p>
        <div
          className={`mt-12 flex flex-col items-center gap-3 sm:flex-row ${ready ? "intro-rise" : "opacity-0"}`}
          style={{ animationDelay: "1.05s" }}
        >
          <Link
            to="/"
            className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-9 text-[0.9375rem] font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Call2Me 시작하기
          </Link>
          <Link
            to="/about"
            className="inline-flex h-14 items-center justify-center rounded-md border border-input bg-card/60 px-9 text-[0.9375rem] font-medium text-foreground transition-colors hover:border-foreground"
          >
            서비스 소개
          </Link>
        </div>
      </main>

      {/* Bottom hint */}
      <footer
        className={`relative z-10 pb-10 text-center ${ready ? "intro-rise" : "opacity-0"}`}
        style={{ animationDelay: "1.3s" }}
      >
        <p className="text-xs tracking-wide text-subtle">1인 네일 · 속눈썹 · 에스테틱샵을 위한 예약 서비스</p>
      </footer>
    </div>
  );
}
