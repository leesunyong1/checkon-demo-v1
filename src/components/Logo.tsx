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
  const normalSrc =
    typeof checkonLogo === "string" ? checkonLogo : (checkonLogo as { src: string }).src;
  const whiteSrc =
    typeof checkonLogoWhite === "string"
      ? checkonLogoWhite
      : (checkonLogoWhite as { src: string }).src;

  if (inverted) {
    return (
      <img
        src={whiteSrc}
        alt="CheckOn Logo"
        width={128}
        height={128}
        loading="eager"
        className={`shrink-0 object-contain select-none ${className}`}
      />
    );
  }

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      {/* Light mode: Charcoal C */}
      <img
        src={normalSrc}
        alt="CheckOn Logo"
        width={128}
        height={128}
        loading="eager"
        className="h-full w-full object-contain select-none block dark:hidden transition-opacity duration-200"
      />
      {/* Dark mode: Pure White C */}
      <img
        src={whiteSrc}
        alt="CheckOn Logo"
        width={128}
        height={128}
        loading="eager"
        className="h-full w-full object-contain select-none hidden dark:block transition-opacity duration-200"
      />
    </span>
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
      className={`inline-flex items-center gap-2 font-sans font-bold tracking-tight select-none transition-colors duration-200 ${
        inverted ? "text-white" : "text-[#111111] dark:text-white"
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
