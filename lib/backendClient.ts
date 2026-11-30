import "server-only";

import type { ErrorCode, PrepareInfo, VideoInfo } from "@/types/api";
import { errorMessages } from "@/lib/errors";
import { getServerConfig } from "@/lib/serverConfig";

export class BackendError extends Error {
  constructor(public readonly code: ErrorCode, public readonly status: number) {
    super(code);
    this.name = "BackendError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isErrorCode(value: string): value is ErrorCode {
  return Object.prototype.hasOwnProperty.call(errorMessages, value);
}

function isVideoInfo(value: unknown): value is VideoInfo {
  return isRecord(value) && typeof value.title === "string" && typeof value.thumbnail === "string" &&
    typeof value.durationSec === "number" && typeof value.platform === "string" && Array.isArray(value.formats);
}

function isPrepareInfo(value: unknown): value is PrepareInfo {
  return isRecord(value) && typeof value.fileId === "string" && typeof value.filename === "string" &&
    typeof value.downloadUrl === "string" && typeof value.expiresAt === "string";
}

async function call<T>(
  path: "info" | "prepare",
  body: Record<string, string>,
  timeoutMs: number,
  valid: (value: unknown) => value is T,
): Promise<T> {
  const config = getServerConfig();
  if ("missing" in config) throw new BackendError("SERVER_MISCONFIGURED", 500);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${config.backendUrl.replace(/\/$/, "")}/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": config.apiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new BackendError("UPSTREAM_ERROR", 502);
    }
    if (!isRecord(payload) || payload.ok !== true || !valid(payload.data)) {
      const rawCode = isRecord(payload) && isRecord(payload.error) && typeof payload.error.code === "string"
        ? payload.error.code : "";
      const code = isErrorCode(rawCode) ? rawCode : "UPSTREAM_ERROR";
      throw new BackendError(code, response.ok ? 502 : response.status);
    }
    return payload.data;
  } catch (error) {
    if (error instanceof BackendError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new BackendError("UPSTREAM_TIMEOUT", 504);
    throw new BackendError("NETWORK", 502);
  } finally {
    clearTimeout(timer);
  }
}

export const info = (url: string) => call("info", { url }, 25_000, isVideoInfo);
export const prepare = (url: string, formatId: string) => call("prepare", { url, formatId }, 140_000, isPrepareInfo);
