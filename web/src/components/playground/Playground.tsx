"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { API_URL, type ApiResponse } from "@/lib/api";
import { checkHealth, useApiHealth } from "@/lib/api-health";
import { buttonClass } from "@/components/ui/button";
import { JobQueueDemo } from "./JobQueueDemo";
import { RateLimiterDemo } from "./RateLimiterDemo";
import { ResponsePanel } from "./ResponsePanel";
import { ShortenerDemo } from "./ShortenerDemo";

const TABS = [
  { id: "ratelimit", label: "Rate limiter", endpoint: "POST /v1/ratelimit/hit", hint: "fire a request to see the raw response" },
  { id: "links", label: "URL shortener", endpoint: "POST /v1/links", hint: "shorten a url to see the raw response" },
  { id: "jobs", label: "Job queue", endpoint: "POST /v1/jobs · SSE", hint: "submit a job to see the raw response" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function Playground() {
  const health = useApiHealth();
  const [tab, setTab] = useState<TabId>("ratelimit");
  const [responses, setResponses] = useState<Record<TabId, ApiResponse | null>>({
    ratelimit: null,
    links: null,
    jobs: null,
  });

  // Every demo stays mounted so its state and open streams survive tab switches.
  const report = useMemo(() => {
    const forTab = (id: TabId) => (res: ApiResponse) => setResponses((r) => ({ ...r, [id]: res }));
    return { ratelimit: forTab("ratelimit"), links: forTab("links"), jobs: forTab("jobs") };
  }, []);

  const onTabKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = TABS.findIndex((t) => t.id === tab);
    const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    setTab(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  const active = TABS.find((t) => t.id === tab)!;

  return (
    <div>
      {health.state === "offline" && (
        <div role="status" className="mb-6 flex flex-col gap-4 border border-danger/60 bg-danger/10 p-5 md:flex-row md:items-center md:justify-between">
          <p className="font-mono text-sm">
            <span className="text-danger">✕ API offline</span> at {API_URL}. Start it locally with{" "}
            <code className="bg-bg px-1.5 py-0.5 text-accent">cd api && go run ./cmd/server</code>
          </p>
          <button type="button" onClick={() => void checkHealth()} className={buttonClass("ghost", "shrink-0")}>
            Retry
          </button>
        </div>
      )}

      <div role="tablist" aria-label="API demos" onKeyDown={onTabKey} className="grid border border-line sm:grid-cols-3">
        {TABS.map((t, i) => {
          const selected = t.id === tab;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(t.id)}
              className={`flex items-baseline gap-3 border-line px-5 py-4 text-left transition-colors not-last:border-b sm:not-last:border-r sm:not-last:border-b-0 ${
                selected ? "bg-accent text-bg" : "hover:bg-surface"
              }`}
            >
              <span className={`font-mono text-xs ${selected ? "text-bg/70" : "text-subtle"}`}>0{i + 1}</span>
              <span>
                <span className="block font-display text-xl font-bold uppercase">{t.label}</span>
                <span className={`block font-mono text-[11px] ${selected ? "text-bg/70" : "text-subtle"}`}>{t.endpoint}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="border border-line bg-surface/60 p-5 md:p-7">
          <div id="panel-ratelimit" role="tabpanel" aria-labelledby="tab-ratelimit" hidden={tab !== "ratelimit"}>
            <RateLimiterDemo onResponse={report.ratelimit} />
          </div>
          <div id="panel-links" role="tabpanel" aria-labelledby="tab-links" hidden={tab !== "links"}>
            <ShortenerDemo onResponse={report.links} />
          </div>
          <div id="panel-jobs" role="tabpanel" aria-labelledby="tab-jobs" hidden={tab !== "jobs"}>
            <JobQueueDemo onResponse={report.jobs} />
          </div>
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ResponsePanel response={responses[tab]} placeholder={active.hint} />
        </div>
      </div>
    </div>
  );
}
