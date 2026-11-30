import { NextRequest, NextResponse } from "next/server";
import type { ApiResponse, ErrorCode, PrepareInfo } from "@/types/api";
import { prepare, BackendError } from "@/lib/backendClient";
import { parseMediaUrl } from "@/lib/validators";
import { clientIpHash, consumeRateLimit, sameOrigin } from "@/lib/requestSecurity";
import { getServerConfig } from "@/lib/serverConfig";
import { errorMessages } from "@/lib/errors";

export const maxDuration = 150;
// Long downloads need the job-based flow of Phase 3 on serverless hosting.

function errorResponse(code: ErrorCode, status: number, retryAfterSec?: number) {
  const details = errorMessages[code] ?? errorMessages.UPSTREAM_ERROR;
  const body: ApiResponse<never> = { ok: false, error: { code, message: details.message, hint: details.hint, ...(retryAfterSec ? { retryAfterSec } : {}) } };
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function statusFor(code: ErrorCode) {
  if (code === "UNAUTHORIZED") return 401;
  if (code === "RATE_LIMITED") return 429;
  if (code === "SERVER_MISCONFIGURED") return 500;
  if (code === "UPSTREAM_TIMEOUT") return 504;
  if (code === "BUSY") return 503;
  if (["NETWORK", "UPSTREAM_ERROR"].includes(code)) return 502;
  return ["CONTENT_UNAVAILABLE", "TOO_LONG", "TOO_LARGE"].includes(code) ? 422 : 400;
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return errorResponse("INVALID_URL", 400);
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return errorResponse("INVALID_URL", 400);
  const raw = await request.text();
  if (raw.length > 4096) return errorResponse("INVALID_URL", 400);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return errorResponse("INVALID_URL", 400); }
  if (typeof body !== "object" || body === null) return errorResponse("INVALID_URL", 400);
  const input = body as { url?: unknown; formatId?: unknown };
  if (typeof input.url !== "string" || typeof input.formatId !== "string" || !input.formatId) return errorResponse("INVALID_URL", 400);
  const parsed = parseMediaUrl(input.url.trim());
  if ("code" in parsed) return errorResponse(parsed.code, parsed.code === "INVALID_URL" ? 400 : 422);
  const config = getServerConfig();
  if ("missing" in config) {
    config.missing.forEach((name) => console.error(`Prepare route missing config variable ${name}`));
    return errorResponse("SERVER_MISCONFIGURED", 500);
  }
  const hash = clientIpHash(request, config.ipSalt, config.trustProxyHeaders);
  if (!(await consumeRateLimit(hash, 5))) return errorResponse("RATE_LIMITED", 429, 60);
  try {
    const data: PrepareInfo = await prepare(parsed.url.toString(), input.formatId);
    const response: ApiResponse<PrepareInfo> = { ok: true, data };
    return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const backendError = error instanceof BackendError ? error : new BackendError("UPSTREAM_ERROR", 502);
    return errorResponse(backendError.code, statusFor(backendError.code));
  }
}
