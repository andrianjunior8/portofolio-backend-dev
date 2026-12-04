"use client";

import { useEffect, useRef, useState } from "react";
import { API_URL, type ApiResponse } from "@/lib/api";
import { useApiHealth } from "@/lib/api-health";
import { buttonClass } from "@/components/ui/button";
import { useApiCall } from "./useApiCall";

type Job = {
  id: string;
  type: string;
  steps: number;
  status: "queued" | "processing" | "done";
  progress: number;
  worker?: number;
  result?: string;
};

const TYPES = ["thumbnail", "email", "report"] as const;
const MAX_SHOWN = 8;

export function JobQueueDemo({ onResponse }: { onResponse: (res: ApiResponse) => void }) {
  const run = useApiCall(onResponse);
  const health = useApiHealth();
  const [type, setType] = useState<(typeof TYPES)[number]>("thumbnail");
  const [steps, setSteps] = useState(6);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stream, setStream] = useState<{ id: number; line: string }[]>([]);
  const sources = useRef(new Map<string, EventSource>());
  const seq = useRef(0);

  useEffect(() => {
    const open = sources.current;
    return () => {
      open.forEach((es) => es.close());
      open.clear();
    };
  }, []);

  const apply = (job: Job) => setJobs((js) => js.map((j) => (j.id === job.id ? job : j)));

  const follow = (id: string) => {
    const es = new EventSource(`${API_URL}/v1/jobs/${id}/events`);
    sources.current.set(id, es);
    const close = () => {
      es.close();
      sources.current.delete(id);
    };
    es.addEventListener("status", (e) => {
      const job = JSON.parse((e as MessageEvent<string>).data) as Job;
      apply(job);
      const n = ++seq.current;
      setStream((s) => [...s.slice(-7), { id: n, line: formatEvent(job) }]);
      if (job.status === "done") close();
    });
    es.onerror = () => {
      // The stream dropped before the job finished; fall back to one poll.
      close();
      void run<Job>("GET", `/v1/jobs/${id}`).then((res) => res?.ok && apply(res.body));
    };
  };

  const submit = async () => {
    const res = await run<Job>("POST", "/v1/jobs", { type, steps });
    if (!res || res.status !== 202) return;
    setJobs((js) => [res.body, ...js].slice(0, MAX_SHOWN));
    follow(res.body.id);
  };

  const burst = () => Promise.all(Array.from({ length: 6 }, submit));

  const poolSize = health.state === "online" ? health.data.workers.size : 4;
  const busyBy = new Map(jobs.filter((j) => j.status === "processing" && j.worker).map((j) => [j.worker!, j]));

  return (
    <div className="flex flex-col gap-6">
      <p className="text-subtle">
        Jobs go into a bounded channel drained by a pool of <span className="text-fg">{poolSize} goroutines</span>.
        Progress streams back over <span className="font-mono text-fg">Server-Sent Events</span>. Submit a burst and
        watch the extras wait their turn.
      </p>

      <div className="flex flex-col gap-4">
        <div role="radiogroup" aria-label="Job type" className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={`border px-3 py-1.5 font-mono text-xs uppercase transition-colors ${
                type === t ? "border-accent bg-accent text-bg" : "border-line text-subtle hover:border-fg hover:text-fg"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-4 font-mono text-xs text-subtle uppercase">
          steps
          <input
            type="range"
            min={3}
            max={12}
            value={steps}
            onChange={(e) => setSteps(Number(e.target.value))}
            className="flex-1 accent-[var(--color-accent)]"
          />
          <span className="w-6 text-right text-fg tabular-nums">{steps}</span>
        </label>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => void submit()} className={buttonClass("primary")}>
            Submit job
          </button>
          <button type="button" onClick={() => void burst()} className={buttonClass("ghost")}>
            Submit ×6
          </button>
        </div>
      </div>

      <div>
        <p className="mb-2 font-mono text-[11px] tracking-wide text-subtle uppercase">worker pool (your jobs)</p>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${poolSize}, minmax(0, 1fr))` }}>
          {Array.from({ length: poolSize }, (_, i) => {
            const job = busyBy.get(i + 1);
            return (
              <div
                key={i}
                className={`border px-2 py-2 font-mono text-[11px] transition-colors ${
                  job ? "border-accent bg-accent text-bg" : "border-line text-subtle"
                }`}
              >
                w{i + 1}
                <span className="block truncate">{job ? job.type : "idle"}</span>
              </div>
            );
          })}
        </div>
      </div>

      {jobs.length > 0 && (
        <ul className="flex flex-col gap-2">
          {jobs.map((j) => (
            <li key={j.id} className="border border-line bg-bg px-3 py-2 font-mono text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-fg">
                  {j.id} <span className="text-subtle">· {j.type}</span>
                </span>
                <span className={j.status === "done" ? "text-accent" : j.status === "processing" ? "text-fg" : "text-warn"}>
                  {j.status}
                  {j.worker ? ` · w${j.worker}` : ""}
                </span>
              </div>
              <div className="mt-2 h-1.5 bg-line">
                <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${j.progress}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {stream.length > 0 && (
        <pre aria-label="Event stream" className="overflow-x-auto border border-dashed border-line p-3 font-mono text-[11px] leading-relaxed text-subtle">
          {stream.map((s) => (
            <div key={s.id}>
              <span className="text-accent">event:</span> status <span className="text-fg">{s.line}</span>
            </div>
          ))}
        </pre>
      )}
    </div>
  );
}

function formatEvent(j: Job) {
  const worker = j.worker ? ` w${j.worker}` : "";
  return `${j.id.slice(-6)} ${j.status} ${j.progress}%${worker}`;
}
