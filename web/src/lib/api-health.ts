"use client";

import { useSyncExternalStore } from "react";
import { API_CONFIGURED, call } from "./api";

export type HealthBody = {
  status: string;
  version: string;
  go: string;
  uptime_s: number;
  goroutines: number;
  workers: { size: number; busy: number; queued: number };
};

export type ApiHealth =
  | { state: "checking" }
  | { state: "offline" }
  | { state: "online"; ms: number; data: HealthBody };

const POLL_MS = 30_000;
const INITIAL: ApiHealth = { state: "checking" };

// One poller shared by every component that shows API status.
let current: ApiHealth = INITIAL;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function publish(next: ApiHealth) {
  current = next;
  listeners.forEach((l) => l());
}

export async function checkHealth() {
  try {
    const res = await call<HealthBody>("GET", "/healthz");
    publish(res.ok ? { state: "online", ms: res.ms, data: res.body } : { state: "offline" });
  } catch {
    publish({ state: "offline" });
  }
}

/** Lets a failed playground call flip the shared status without waiting for the next poll. */
export function markOffline() {
  publish({ state: "offline" });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // With no API deployed, stay quiet instead of polling a localhost that
  // every visitor's browser would try (and fail) to reach.
  if (!API_CONFIGURED) {
    if (current.state === "checking") publish({ state: "offline" });
    return () => listeners.delete(listener);
  }
  if (listeners.size === 1) {
    void checkHealth();
    timer = setInterval(checkHealth, POLL_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) clearInterval(timer);
  };
}

export function useApiHealth(): ApiHealth {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => INITIAL,
  );
}
