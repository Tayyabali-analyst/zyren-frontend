"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import type { ApiResponse, ErrorCode, PrepareInfo, VideoInfo } from "@/types/api";
import { friendlyError } from "@/lib/errors";
import { parseMediaUrl } from "@/lib/validators";

export type DownloadState =
  | { status: "idle"; url: string }
  | { status: "checking"; url: string }
  | { status: "choosing"; url: string; info: VideoInfo; selectedFormatId: string }
  | { status: "preparing"; url: string; info: VideoInfo; selectedFormatId: string; elapsed: number }
  | { status: "ready"; url: string; info: VideoInfo; selectedFormatId: string; prepared: PrepareInfo }
  | { status: "expired"; url: string; info: VideoInfo; selectedFormatId: string }
  | { status: "error"; url: string; code: ErrorCode; retryAfterSec?: number };

export type DownloadAction =
  | { type: "url"; url: string }
  | { type: "checking" }
  | { type: "choosing"; info: VideoInfo; selectedFormatId: string }
  | { type: "preparing" }
  | { type: "elapsed"; elapsed: number }
  | { type: "ready"; prepared: PrepareInfo }
  | { type: "expired" }
  | { type: "error"; code: ErrorCode; retryAfterSec?: number };

export function downloaderReducer(state: DownloadState, action: DownloadAction): DownloadState {
  switch (action.type) {
    case "url": return { status: "idle", url: action.url };
    case "checking": return { status: "checking", url: state.url };
    case "choosing": return { status: "choosing", url: state.url, info: action.info, selectedFormatId: action.selectedFormatId };
    case "preparing":
      return state.status === "choosing" || state.status === "expired"
        ? { ...state, status: "preparing", elapsed: 0 } : state;
    case "elapsed": return state.status === "preparing" ? { ...state, elapsed: action.elapsed } : state;
    case "ready": return state.status === "preparing" ? { ...state, status: "ready", prepared: action.prepared } : state;
    case "expired":
      return state.status === "ready" ? { status: "expired", url: state.url, info: state.info, selectedFormatId: state.selectedFormatId } : state;
    case "error": return { status: "error", url: state.url, code: action.code, retryAfterSec: action.retryAfterSec };
  }
}

const initialState: DownloadState = { status: "idle", url: "" };

export function bestFormat(formats: VideoInfo["formats"]) {
  const video = formats
    .filter((format) => format.ext === "mp4")
    .sort((a, b) => Number(/(\d+)p/.exec(b.label)?.[1] ?? 0) - Number(/(\d+)p/.exec(a.label)?.[1] ?? 0));
  return video.find((format) => Number(/(\d+)p/.exec(format.label)?.[1] ?? 0) <= 720)?.id
    ?? video[0]?.id
    ?? formats[0]?.id
    ?? "";
}

export function useDownloader() {
  const [state, dispatch] = useReducer(downloaderReducer, initialState);
  const requestRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const request = useCallback(async <T,>(path: string, body: object, timeout: number): Promise<T> => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: controller.signal });
      const payload = await response.json() as ApiResponse<T>;
      if (!payload.ok) throw Object.assign(new Error(payload.error.message), { code: payload.error.code, retryAfterSec: payload.error.retryAfterSec });
      return payload.data;
    } catch (error) {
      if (controller.signal.aborted) throw Object.assign(new Error("Request timed out."), { code: "CLIENT_TIMEOUT" as const });
      throw error;
    } finally {
      window.clearTimeout(timer);
      if (requestRef.current === controller) requestRef.current = null;
    }
  }, []);

  const reset = useCallback((url: string) => {
    requestIdRef.current += 1;
    requestRef.current?.abort();
    requestRef.current = null;
    dispatch({ type: "url", url });
  }, []);

  const check = useCallback(async (input: string) => {
    reset(input.trim());
    const parsed = parseMediaUrl(input.trim());
    if ("code" in parsed) {
      dispatch({ type: "error", code: parsed.code });
      return;
    }
    dispatch({ type: "checking" });
    const requestId = ++requestIdRef.current;
    try {
      const data = await request<VideoInfo>("/api/info", { url: parsed.url.toString() }, 30_000);
      if (requestId !== requestIdRef.current) return;
      dispatch({ type: "choosing", info: data, selectedFormatId: bestFormat(data.formats) });
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      dispatch({ type: "error", code: (error as { code?: ErrorCode }).code ?? "NETWORK", retryAfterSec: (error as { retryAfterSec?: number }).retryAfterSec });
    }
  }, [request, reset]);

  const prepare = useCallback(async () => {
    if (state.status !== "choosing" && state.status !== "expired") return;
    const requestId = ++requestIdRef.current;
    dispatch({ type: "preparing" });
    try {
      const prepared = await request<PrepareInfo>("/api/prepare", { url: state.url, formatId: state.selectedFormatId }, 145_000);
      if (requestId !== requestIdRef.current) return;
      dispatch({ type: "ready", prepared });
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      dispatch({ type: "error", code: (error as { code?: ErrorCode }).code ?? "NETWORK", retryAfterSec: (error as { retryAfterSec?: number }).retryAfterSec });
    }
  }, [request, state]);

  useEffect(() => {
    if (state.status !== "preparing") return;
    const started = Date.now();
    const timer = window.setInterval(() => dispatch({ type: "elapsed", elapsed: Math.floor((Date.now() - started) / 1000) }), 1000);
    return () => window.clearInterval(timer);
  }, [state.status]);

  useEffect(() => () => requestRef.current?.abort(), []);
  return {
    state,
    dispatch,
    reset,
    check,
    prepare,
    cancel: () => {
      reset(state.url);
    },
  };
}

export { friendlyError };
