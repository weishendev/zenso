"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createRing, type Variant } from "@/lib/enso-renderer";

const media = "(prefers-reduced-motion: reduce)";
function subscribe(onChange: () => void) {
  const query = window.matchMedia(media);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const reduced = () => window.matchMedia(media).matches;
const serverReduced = () => true;

export default function EnsoCanvas() {
  const [variant, setVariant] = useState<Variant>(2);
  const preferStill = useSyncExternalStore(subscribe, reduced, serverReduced);
  const [pauseOverride, setPauseOverride] = useState<boolean>();
  const paused = pauseOverride ?? preferStill;
  const stage = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const angle = useRef(90);
  const engine = useRef<ReturnType<typeof createRing> | null>(null);

  useEffect(() => {
    const ring = createRing(
      stage.current!,
      button.current!,
      base.current!,
      overlay.current!,
      variant,
      angle,
      true,
    );
    engine.current = ring;
    return () => {
      ring.destroy();
      engine.current = null;
    };
  }, [variant]);
  useEffect(() => {
    engine.current?.setPaused(paused);
  }, [paused, variant]);

  return (
    <div ref={stage} className="absolute inset-0 overflow-hidden">
      <button
        ref={button}
        type="button"
        aria-label="Turn the ring. Click to switch views or use left and right arrow keys."
        className="absolute top-[48%] left-1/2 aspect-[1.52] max-h-[85%] w-[68.75%] -translate-1/2 cursor-grab touch-pan-y select-none active:cursor-grabbing max-[581px]:top-[47%] max-[581px]:aspect-[0.94624] max-[581px]:max-h-[76%] max-[581px]:w-full"
      >
        <canvas ref={base} aria-hidden="true" className="absolute inset-0 size-full" />
        <canvas
          ref={overlay}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2"
        />
      </button>
      <div
        role="group"
        aria-label="Ring design"
        className="absolute top-1/2 left-gutter -ml-4 flex -translate-y-1/2 flex-col max-[581px]:top-[max(6rem,15%)]"
      >
        {([1, 2] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={variant === id}
            aria-label={id === 1 ? "1 · Binary particles" : "2 · Binary threads"}
            onClick={() => setVariant(id)}
            className="group flex size-11 cursor-pointer items-center gap-2 text-base text-muted transition-colors hover:text-ink aria-pressed:font-medium aria-pressed:text-ink"
          >
            <span
              aria-hidden="true"
              className="h-px w-2 bg-current opacity-0 transition-opacity group-aria-pressed:opacity-100"
            />
            {id}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label={paused ? "Play motion" : "Pause motion"}
        onClick={() => setPauseOverride(!paused)}
        className="absolute top-3.5 left-1/2 grid size-11 -translate-x-1/2 cursor-pointer place-items-center text-muted hover:text-ink sm:top-5"
      >
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
          <path d={paused ? "M4 2l9 6-9 6z" : "M4 2.8h2.2v10.4H4zM9.8 2.8H12v10.4H9.8z"} />
        </svg>
      </button>
    </div>
  );
}
