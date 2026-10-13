type LogoProps = {
  className?: string;
  withWordmark?: boolean;
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
};

/**
 * CheckOn brand mark:
 * Bold 'C' arc with an emerald green checkmark (#10B981) inside.
 * Faithfully matches the CheckOn brand identity.
 */
export function LogoMark({
  className = "h-7 w-7",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="CheckOn"
      className={`shrink-0 ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* C Arc */}
      <path
        d="M 23.5 10.2 A 10.5 10.5 0 1 0 23.5 21.8"
        stroke={inverted ? "#FFFFFF" : "currentColor"}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* Green Checkmark */}
      <path
        d="M 11.5 16.2 L 15.2 19.8 L 21.8 12.2"
        stroke="#10B981"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * CheckOn squircle badge variation (as seen in Logo Variations guide)
 */
export function LogoBadge({
  className = "h-10 w-10",
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-center rounded-2xl p-2 transition-transform ${
        dark
          ? "bg-[#111111] text-white shadow-md ring-1 ring-white/10"
          : "bg-white text-[#111111] shadow-md ring-1 ring-black/5"
      } ${className}`}
    >
      <LogoMark className="h-full w-full" inverted={dark} />
    </div>
  );
}

export function Logo({
  className = "",
  withWordmark = true,
  inverted = false,
  size = "md",
}: LogoProps) {
  const markSize = size === "sm" ? "h-6 w-6" : size === "lg" ? "h-8 w-8" : "h-7 w-7";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <span
      className={`inline-flex items-center gap-2.5 font-sans font-bold tracking-tight select-none ${
        inverted ? "text-white" : "text-foreground"
      } ${className}`}
    >
      <LogoMark className={markSize} inverted={inverted} />
      {withWordmark ? (
        <span className={`${textSize} font-bold tracking-tight leading-none`}>
          Check<span className="text-[#10B981]">On</span>
        </span>
      ) : null}
    </span>
  );
}
