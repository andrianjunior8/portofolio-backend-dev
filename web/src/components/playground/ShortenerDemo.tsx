"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { ApiResponse } from "@/lib/api";
import { buttonClass } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/CopyButton";
import { useApiCall } from "./useApiCall";

type LinkBody = {
  code: string;
  url: string;
  short_url: string;
  hits: number;
  expires_at: string;
};

type ErrorBody = { error?: { code: string; message: string } };

const SAMPLES = [
  { label: "a real url", url: "https://go.dev/blog/pipelines" },
  { label: "cloud metadata ip", url: "http://169.254.169.254/latest/meta-data" },
  { label: "wrong scheme", url: "ftp://example.com/file" },
];

export function ShortenerDemo({ onResponse }: { onResponse: (res: ApiResponse) => void }) {
  const run = useApiCall(onResponse);
  const [url, setUrl] = useState(SAMPLES[0].url);
  const [link, setLink] = useState<LinkBody | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!link) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [link]);

  const shorten = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await run<LinkBody & ErrorBody>("POST", "/v1/links", { url });
    setBusy(false);
    if (!res) return;
    if (res.ok) {
      setLink(res.body);
      setError(null);
    } else {
      setError(res.body?.error?.message ?? `request failed with ${res.status}`);
    }
  };

  const inspect = async () => {
    if (!link) return;
    const res = await run<LinkBody>("GET", `/v1/links/${link.code}`);
    if (res?.ok) setLink(res.body);
    else if (res) setError("link expired");
  };

  const left = link && now ? Math.max(0, new Date(link.expires_at).getTime() - now) : 0;
  const ttl = `${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-subtle">
        An in-memory store with a <span className="text-fg">1 hour TTL</span> and a sweeper goroutine. URLs are
        validated server-side: only public <span className="font-mono text-fg">http(s)</span> hosts get through.
      </p>

      <form onSubmit={shorten} className="flex flex-col gap-3">
        <label htmlFor="shorten-url" className="font-mono text-[11px] tracking-wide text-subtle uppercase">
          long url
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="shorten-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            className="min-w-0 flex-1 border border-line bg-bg px-4 py-3 font-mono text-sm text-fg outline-none focus:border-accent"
          />
          <button type="submit" disabled={busy || !url} className={buttonClass("primary")}>
            Shorten
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <button
              key={s.url}
              type="button"
              onClick={() => setUrl(s.url)}
              className="border border-dashed border-line px-2.5 py-1 font-mono text-[11px] text-subtle transition-colors hover:border-accent hover:text-accent"
            >
              try {s.label}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <p role="alert" className="border-l-2 border-warn pl-3 font-mono text-sm text-warn">
          {error}
        </p>
      )}

      {link && (
        <div className="border border-line bg-bg p-5">
          <p className="font-mono text-[11px] tracking-wide text-subtle uppercase">short link</p>
          <a
            href={link.short_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block font-display text-2xl font-bold break-all text-accent hover:underline md:text-3xl"
          >
            {link.short_url.replace(/^https?:\/\//, "")} ↗
          </a>
          <dl className="mt-4 grid grid-cols-3 gap-3 font-mono text-xs">
            <div>
              <dt className="text-subtle uppercase">code</dt>
              <dd className="text-fg">{link.code}</dd>
            </div>
            <div>
              <dt className="text-subtle uppercase">hits</dt>
              <dd className="text-fg tabular-nums">{link.hits}</dd>
            </div>
            <div>
              <dt className="text-subtle uppercase">expires in</dt>
              <dd className="text-fg tabular-nums">{ttl}</dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => void inspect()} className={buttonClass("ghost")}>
              Inspect (GET)
            </button>
            <CopyButton value={link.short_url} />
          </div>
        </div>
      )}
    </div>
  );
}
