"use client";

import { useEffect, useRef } from "react";

export default function ReadingProgress({ targetId }: { targetId: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = ref.current;
    const target = document.getElementById(targetId);
    if (!bar || !target) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | null = null;

    const update = () => {
      frame = null;
      if (reduce.matches) {
        bar.style.opacity = "0";
        bar.style.transform = "scaleX(0)";
        return;
      }
      const rect = target.getBoundingClientRect();
      const span = Math.max(1, target.offsetHeight - window.innerHeight);
      const scrolled = -rect.top;
      if (scrolled <= 0) {
        bar.style.opacity = "0";
        bar.style.transform = "scaleX(0)";
        return;
      }
      const progress = Math.max(0, Math.min(1, scrolled / span));
      bar.style.opacity = "1";
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reduce.addEventListener("change", update);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduce.removeEventListener("change", update);
    };
  }, [targetId]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-px origin-left bg-accent opacity-0 transition-opacity duration-150 ease-out motion-reduce:hidden"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
