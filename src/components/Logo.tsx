type LogoProps = {
  className?: string;
  withWordmark?: boolean;
};

/**
 * C2M monogram: a clear C, a geometric 2, an M, and the brand dot.
 * Drawn with straight strokes and one arc so it never reads as 8 or ∞.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 32"
      role="img"
      aria-label="Call2Me"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* C */}
      <path
        d="M16 7.5a9 9 0 1 0 0 17"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="square"
      />
      {/* 2 */}
      <path
        d="M23 9.5c0-2 1.9-3.5 4.2-3.5 2.4 0 4.3 1.6 4.3 3.7 0 1.5-.9 2.6-2.4 4L23 20.5v0h8.8"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="square"
      />
      {/* M */}
      <path
        d="M38 25V7.5l7 9.5 7-9.5V25"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="square"
      />
      {/* brand dot */}
      <circle cx="58" cy="24" r="2.6" fill="var(--color-brand)" />
    </svg>
  );
}

export function Logo({ className, withWordmark = true }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 text-foreground ${className ?? ""}`}>
      <LogoMark className="h-5 w-auto sm:h-6" />
      {withWordmark ? (
        <span className="text-[0.8125rem] font-semibold tracking-[0.2em] text-foreground">
          CALL2ME
        </span>
      ) : null}
    </span>
  );
}
