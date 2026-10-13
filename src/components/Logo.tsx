type LogoProps = { className?: string; withWordmark?: boolean };

export function LogoMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 40 40" role="img" aria-label="CheckOn" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M30.5 9.5a15 15 0 1 0 0 21" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
    <path d="m14.5 19.5 4.5 4.5 9-9" stroke="var(--brand)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function Logo({ className, withWordmark = true }: LogoProps) {
  return <span className={`inline-flex items-center gap-2 font-semibold ${className ?? "text-foreground"}`}>
    <LogoMark className="h-8 w-8 shrink-0" />
    {withWordmark && <span className="text-xl tracking-normal">CheckOn</span>}
  </span>;
}
