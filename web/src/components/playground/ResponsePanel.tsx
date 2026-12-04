import type { ReactNode } from "react";
import { API_URL, type ApiResponse } from "@/lib/api";

const STATUS_TEXT: Record<number, string> = {
  200: "OK",
  201: "Created",
  202: "Accepted",
  302: "Found",
  400: "Bad Request",
  403: "Forbidden",
  404: "Not Found",
  413: "Payload Too Large",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

function statusColor(status: number) {
  if (status < 300) return "bg-accent text-bg";
  if (status < 500) return "bg-warn text-bg";
  return "bg-danger text-bg";
}

export function ResponsePanel({ response, placeholder }: { response: ApiResponse | null; placeholder: string }) {
  return (
    <div className="flex min-h-[220px] flex-col lg:min-h-[420px] border border-line bg-bg font-mono text-[13px] leading-relaxed">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 text-[11px] tracking-wide text-subtle uppercase">
        <span>response</span>
        {response && (
          <span className="flex items-center gap-2">
            <span className={`px-1.5 py-0.5 font-semibold ${statusColor(response.status)}`}>
              {response.status} {STATUS_TEXT[response.status] ?? ""}
            </span>
            <span className="text-fg">{response.ms}ms</span>
          </span>
        )}
      </div>

      {!response ? (
        <p className="m-auto max-w-[28ch] px-6 py-10 text-center text-subtle">
          <span className="text-accent">{"//"}</span> {placeholder}
        </p>
      ) : (
        <div className="min-w-0 flex-1 overflow-x-auto px-4 py-4">
          <p className="break-all">
            <span className="text-accent">{response.method}</span> {API_URL}
            {response.path}
          </p>
          {response.requestBody !== undefined && (
            <pre className="mt-1 text-subtle">{JSON.stringify(response.requestBody)}</pre>
          )}

          <ul className="mt-4 border-t border-dashed border-line pt-3">
            {response.headers.map(([name, value]) => (
              <li key={name} className="break-all">
                <span className="text-subtle">{name}:</span> {value}
              </li>
            ))}
          </ul>

          <pre className="mt-4 border-t border-dashed border-line pt-3 whitespace-pre-wrap break-all">
            {highlightJSON(response.body)}
          </pre>
        </div>
      )}
    </div>
  );
}

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

/** Minimal JSON syntax colouring; React escapes every piece. */
function highlightJSON(value: unknown): ReactNode[] {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const i = m.index;
    if (i > last) out.push(text.slice(last, i));
    const [whole, str, colon, keyword, num] = m;
    if (str && colon) {
      out.push(<span key={i} className="text-fg">{str}</span>, colon);
    } else if (str) {
      out.push(<span key={i} className="text-accent">{str}</span>);
    } else if (keyword) {
      out.push(<span key={i} className="text-warn">{keyword}</span>);
    } else if (num) {
      out.push(<span key={i} className="text-[#7cc4ff]">{num}</span>);
    } else {
      out.push(whole);
    }
    last = i + whole.length;
  }
  out.push(text.slice(last));
  return out;
}
