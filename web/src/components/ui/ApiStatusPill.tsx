"use client";

import { useApiHealth } from "@/lib/api-health";

export function ApiStatusPill({ className = "" }: { className?: string }) {
  const health = useApiHealth();
  // Hidden until the API is deployed: only show the pill when it actually answers.
  if (health.state !== "online") return null;

  return (
    <span
      aria-live="polite"
      className={`inline-flex items-center gap-2 border border-line bg-surface/80 px-3 py-1.5 font-mono text-[11px] tracking-wide text-fg uppercase ${className}`}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      api online · {health.ms}ms
    </span>
  );
}
