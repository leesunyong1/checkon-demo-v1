import checkonLogo from "@/assets/checkon-logo.png";
import checkonLogoWhite from "@/assets/checkon-logo-white.png";

type LogoProps = {
  className?: string;
  withWordmark?: boolean;
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
};

/**
 * CheckOn brand mark:
 * Uses the ultra-high-definition official brand logo asset.
 * Bold charcoal 'C' with emerald-green checkmark.
 */
export function LogoMark({
  className = "h-7 w-7",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const chosen = inverted ? checkonLogoWhite : checkonLogo;
  const imageSrc = typeof chosen === "string" ? chosen : (chosen as { src: string }).src;

  return (
    <img
      src={imageSrc}
      alt="CheckOn Logo"
      width={128}
      height={128}
      loading="eager"
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
}

/**
 * CheckOn squircle badge variation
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
      className={`flex items-center justify-center rounded-2xl p-1.5 transition-transform ${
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
  const markSize = size === "sm" ? "h-6 w-6" : size === "lg" ? "h-8.5 w-8.5" : "h-7.5 w-7.5";
  const textSize =
    size === "sm" ? "text-[0.9375rem]" : size === "lg" ? "text-xl" : "text-[1.125rem]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-sans font-bold tracking-tight select-none ${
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
