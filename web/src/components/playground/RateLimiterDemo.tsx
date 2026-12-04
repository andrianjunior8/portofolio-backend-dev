"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiResponse } from "@/lib/api";
import { buttonClass } from "@/components/ui/button";
import { useApiCall } from "./useApiCall";

type RateLimitBody = {
  allowed: boolean;
  limit: number;
  remaining: number;
  refill_per_sec: number;
  retry_after_ms: number;
};

type Bucket = { remaining: number; limit: number; rate: number; at: number };

// What the server is configured with; replaced by real numbers after the first call.
const ASSUMED = { limit: 10, rate: 1 };

export function RateLimiterDemo({ onResponse }: { onResponse: (res: ApiResponse) => void }) {
  const run = useApiCall(onResponse);
  const [bucket, setBucket] = useState<Bucket | null>(null);
  const [history, setHistory] = useState<{ id: number; status: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  const seq = useRef(0);

  // Re-render while the bucket refills so the cells fill up smoothly.
  useEffect(() => {
    if (!bucket) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [bucket]);

  const limit = bucket?.limit ?? ASSUMED.limit;
  const rate = bucket?.rate ?? ASSUMED.rate;
  const level = bucket
    ? Math.min(bucket.limit, bucket.remaining + (Math.max(0, now - bucket.at) / 1000) * bucket.rate)
    : limit;

  const hit = useCallback(async () => {
    const res = await run<RateLimitBody>("POST", "/v1/ratelimit/hit");
    if (!res) return false;
    const id = ++seq.current;
    setHistory((h) => [...h.slice(-39), { id, status: res.status }]);
    if (typeof res.body?.remaining === "number") {
      const at = Date.now();
      setBucket({ remaining: res.body.remaining, limit: res.body.limit, rate: res.body.refill_per_sec, at });
      setNow(at);
    }
    return true;
  }, [run]);

  const burst = async () => {
    setBusy(true);
    for (let i = 0; i < 20; i++) {
      if (!(await hit())) break;
    }
    setBusy(false);
  };

  const ok = history.filter((h) => h.status < 300).length;
  const limited = history.filter((h) => h.status === 429).length;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-subtle">
        A token bucket per visitor IP: <span className="text-fg">{limit} tokens</span>, refilling at{" "}
        <span className="text-fg">{rate}/sec</span>. Spend them faster than that and the API answers{" "}
        <span className="font-mono text-warn">429</span> with a <span className="font-mono text-fg">Retry-After</span>{" "}
        header.
      </p>

      <div>
        <div className="mb-2 flex justify-between font-mono text-[11px] tracking-wide text-subtle uppercase">
          <span>bucket</span>
          <span className="tabular-nums">
            <span className="text-fg">{level.toFixed(1)}</span> / {limit} tokens
          </span>
        </div>
        <div className="grid h-20 gap-1.5" style={{ gridTemplateColumns: `repeat(${limit}, minmax(0, 1fr))` }}>
          {Array.from({ length: limit }, (_, i) => {
            const fill = Math.max(0, Math.min(1, level - i));
            return (
              <div key={i} className="relative overflow-hidden border border-line bg-bg">
                <div
                  className={`absolute inset-x-0 bottom-0 ${fill === 1 ? "bg-accent" : "bg-accent/45"}`}
                  style={{ height: `${fill * 100}%` }}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void hit()} disabled={busy} className={buttonClass("primary")}>
          Fire request
        </button>
        <button type="button" onClick={() => void burst()} disabled={busy} className={buttonClass("ghost")}>
          {busy ? "Bursting…" : "Burst ×20"}
        </button>
      </div>

      <div>
        <div className="mb-2 flex gap-4 font-mono text-[11px] tracking-wide text-subtle uppercase">
          <span>
            <span className="text-accent">■</span> 200 × {ok}
          </span>
          <span>
            <span className="text-warn">■</span> 429 × {limited}
          </span>
        </div>
        <ol className="flex min-h-5 flex-wrap gap-1" aria-label="Recent responses">
          {history.map((h) => (
            <li
              key={h.id}
              title={`#${h.id}: ${h.status}`}
              className={`size-4 ${h.status < 300 ? "bg-accent" : h.status === 429 ? "bg-warn" : "bg-danger"}`}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}
