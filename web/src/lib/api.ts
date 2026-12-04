export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");

/**
 * True when there is an API to talk to: an explicit NEXT_PUBLIC_API_URL, or
 * local development where the localhost default is the developer's own API.
 */
export const API_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_API_URL) || process.env.NODE_ENV === "development";

/** Response headers worth showing in the playground, in display order. */
const SHOWN_HEADERS = [
  "content-type",
  "location",
  "retry-after",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "x-request-id",
];

export type ApiResponse<T = unknown> = {
  method: string;
  path: string;
  requestBody?: unknown;
  status: number;
  ok: boolean;
  headers: [string, string][];
  body: T;
  ms: number;
};

/** Thrown when the API cannot be reached at all (offline, DNS, CORS). */
export class ApiOfflineError extends Error {
  constructor() {
    super(`API unreachable at ${API_URL}`);
    this.name = "ApiOfflineError";
  }
}

export async function call<T = unknown>(method: "GET" | "POST", path: string, body?: unknown): Promise<ApiResponse<T>> {
  const started = performance.now();
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiOfflineError();
  }

  const text = await res.text();
  const ms = Math.round(performance.now() - started);
  let parsed: unknown = text;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON; keep the raw text.
  }

  const headers: [string, string][] = [];
  for (const name of SHOWN_HEADERS) {
    const value = res.headers.get(name);
    if (value !== null) headers.push([name, value]);
  }

  return { method, path, requestBody: body, status: res.status, ok: res.ok, headers, body: parsed as T, ms };
}
