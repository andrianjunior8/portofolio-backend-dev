"use client";

import { useCallback } from "react";
import { ApiOfflineError, call, type ApiResponse } from "@/lib/api";
import { markOffline } from "@/lib/api-health";

/**
 * Wraps call() for the demos: every response is reported to onResponse, and
 * an unreachable API flips the shared status to offline instead of throwing.
 */
export function useApiCall(onResponse: (res: ApiResponse) => void) {
  return useCallback(
    async <T,>(method: "GET" | "POST", path: string, body?: unknown): Promise<ApiResponse<T> | null> => {
      try {
        const res = await call<T>(method, path, body);
        onResponse(res);
        return res;
      } catch (err) {
        if (err instanceof ApiOfflineError) {
          markOffline();
          return null;
        }
        throw err;
      }
    },
    [onResponse],
  );
}
