import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 350);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="페이지 맨 위로 이동"
      className={`group fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 flex h-12 w-12 sm:h-13 sm:w-13 flex-col items-center justify-center rounded-full border border-border/80 bg-white/90 dark:bg-zinc-800/90 text-[#111111] dark:text-zinc-100 shadow-md backdrop-blur-md transition-all duration-300 ease-out hover:scale-110 active:scale-95 hover:border-brand/60 hover:shadow-lg hover:bg-white dark:hover:bg-zinc-800 cursor-pointer ${
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      <ChevronUp className="h-5 w-5 text-foreground transition-transform duration-200 group-hover:-translate-y-0.5" />
      <span className="text-[0.625rem] font-bold tracking-tight text-subtle -mt-0.5 group-hover:text-brand transition-colors">
        TOP
      </span>
    </button>
  );
}
