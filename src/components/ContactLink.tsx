"use client";

import { useEffect, useRef, useState } from "react";

export default function ContactLink({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      window.location.href = `mailto:${email}`;
      return;
    }
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <span className="flex items-center gap-1">
      <a
        href={`mailto:${email}`}
        className="underline decoration-1 underline-offset-4 decoration-rope-soft transition-colors duration-150 ease-out hover:text-accent motion-reduce:transition-none"
      >
        Contact
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy email address"
        className="-mr-2 flex min-h-11 min-w-11 cursor-pointer items-center justify-center p-2 text-muted transition-[color,transform] duration-150 ease-out hover:text-ink active:scale-90 motion-reduce:transition-none"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <rect x="5.25" y="5.25" width="8" height="8" rx="1.25" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10.75 3.25v-.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>
    </span>
  );
}
