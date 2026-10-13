import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/lib/theme";

interface ThemeToggleProps {
  className?: string;
  size?: "sm" | "md";
}

export function ThemeToggle({ className = "", size = "md" }: ThemeToggleProps) {
  const { theme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-full border border-border/80 bg-background/50 backdrop-blur-xs text-subtle ${
          size === "sm" ? "h-8 w-8" : "h-9 w-9"
        } ${className}`}
        aria-hidden="true"
      />
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      title={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      className={`group relative inline-flex items-center justify-center rounded-full border border-border/80 bg-background/80 text-foreground backdrop-blur-md shadow-2xs transition-all duration-200 ease-out hover:scale-105 active:scale-95 hover:border-brand/50 hover:bg-accent cursor-pointer ${
        size === "sm" ? "h-8 w-8" : "h-9 w-9"
      } ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400 transition-transform duration-300 group-hover:rotate-45" />
      ) : (
        <Moon className="h-4 w-4 text-zinc-600 transition-transform duration-300 group-hover:-rotate-12" />
      )}
    </button>
  );
}
