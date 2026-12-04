"use client";

import { useApiHealth } from "@/lib/api-health";

/** A live health check against the Go API, shown in the hero as proof of life. */
export function HeroProbe() {
  const health = useApiHealth();
  // Hidden until the API is deployed: only show the probe when it actually answers.
  if (health.state !== "online") return null;

  return (
    <div className="border border-line bg-surface/80 p-4 font-mono text-[12px] leading-relaxed md:text-[13px]">
      <p className="text-subtle">
        <span className="text-accent">$</span> curl -s api/healthz
      </p>
      <p className="mt-1 text-fg">
        <span className="text-accent">200 OK</span> · {health.ms}ms · {health.data.go} · {health.data.goroutines}{" "}
        goroutines · {health.data.workers.size} workers
      </p>
      <span aria-hidden className="mt-1 inline-block h-4 w-2 animate-blink bg-accent align-middle motion-reduce:animate-none" />
    </div>
  );
}
