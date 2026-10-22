import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { ApiResponse, ErrorCode, VideoInfo } from "@/types/api";
import connectMongoDB from "@/lib/mongodb";
import { Download } from "@/models/Download";
import { parseMediaUrl } from "@/lib/validators";

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;
const DEV_IP_SALT = "zyren-nox-development-salt";
const MOCK_PRODUCTION_IP_SALT = "zyren-nox-mock-salt";
const memoryRequests = new Map<string, number[]>();

function responseError(code: ErrorCode, message: string, status: number) {
  const body: ApiResponse = { ok: false, error: { code, message } };
  return NextResponse.json(body, { status });
}

function missingConfig(): string[] {
  if (process.env.USE_MOCK === "true") return [];

  const missing: string[] = [];
  if (!process.env.BACKEND_URL) missing.push("BACKEND_URL");
  if (!process.env.API_KEY) missing.push("API_KEY");
  if (process.env.NODE_ENV === "production" && !process.env.IP_SALT) missing.push("IP_SALT");
  return missing;
}

function requestIpHash(request: NextRequest, salt: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${ip}:${salt}`).digest("hex");
}

function getIpSalt(): string {
  if (process.env.IP_SALT) return process.env.IP_SALT;
  if (process.env.NODE_ENV !== "production") {
    console.warn("IP_SALT is unset; using a fixed development salt.");
    return DEV_IP_SALT;
  }
  return MOCK_PRODUCTION_IP_SALT;
}

function mockVideoInfo(platform: VideoInfo["platform"]): VideoInfo {
  return {
    title: "A preview of your selected media",
    thumbnail: "https://placehold.co/960x540/19222f/7dd3fc?text=Zyren_Nox+Preview",
    durationSec: 138,
    platform,
    formats: [
      { id: "mp4-1080", label: "MP4 1080p", ext: "mp4", sizeBytes: 42_000_000 },
      { id: "mp4-720", label: "MP4 720p", ext: "mp4", sizeBytes: 24_000_000 },
      { id: "mp4-480", label: "MP4 480p", ext: "mp4", sizeBytes: 14_000_000 },
      { id: "mp3", label: "MP3", ext: "mp3", sizeBytes: 4_000_000 },
    ],
  };
}

async function backendInfo(url: string): Promise<VideoInfo> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const upstream = await fetch(`${process.env.BACKEND_URL}/info`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.API_KEY ?? "" },
      body: JSON.stringify({ url }),
      signal: controller.signal,
    });
    if (!upstream.ok) throw new Error(`Upstream responded with ${upstream.status}.`);
    return (await upstream.json()) as VideoInfo;
  } finally {
    clearTimeout(timeout);
  }
}

function countMemoryRequests(hash: string): number {
  const cutoff = Date.now() - RATE_WINDOW_MS;
  const recent = (memoryRequests.get(hash) ?? []).filter((timestamp) => timestamp >= cutoff);
  memoryRequests.set(hash, recent);
  return recent.length;
}

function addMemoryRequest(hash: string) {
  const recent = memoryRequests.get(hash) ?? [];
  recent.push(Date.now());
  memoryRequests.set(hash, recent);
}

async function saveLog(
  dbAvailable: boolean,
  values: { url: string; platform: string; status: "requested" | "success" | "failed"; ipHash: string; errorCode?: string; title?: string },
) {
  if (!dbAvailable) return null;
  try {
    return await Download.create(values) as { _id: unknown };
  } catch (error) {
    console.error("MongoDB request log failed", error instanceof Error ? error.message : "Unknown error");
    return null;
  }
}

export async function POST(request: NextRequest) {
  let requestBody: { url?: unknown };
  try {
    requestBody = (await request.json()) as { url?: unknown };
  } catch {
    return responseError("INVALID_URL", "A URL is required.", 400);
  }

  if (typeof requestBody.url !== "string") {
    return responseError("INVALID_URL", "A URL is required.", 400);
  }

  const parsed = parseMediaUrl(requestBody.url.trim());
  if ("code" in parsed) {
    return responseError(parsed.code, parsed.message, parsed.code === "INVALID_URL" ? 400 : 422);
  }

  const missing = missingConfig();
  if (missing.length > 0) {
    missing.forEach((name) => console.error(`Info route misconfigured: missing ${name}`));
    return responseError("SERVER_MISCONFIGURED", "The preview service is not configured yet.", 500);
  }

  const salt = getIpSalt();
  const hash = requestIpHash(request, salt);
  let dbAvailable = false;
  if (process.env.MONGODB_URI) {
    try {
      await connectMongoDB();
      dbAvailable = true;
    } catch (error) {
      console.error("MongoDB unavailable; using in-memory rate limiting", error instanceof Error ? error.message : "Unknown error");
    }
  }

  let recentCount = 0;
  if (dbAvailable) {
    try {
      recentCount = await Download.countDocuments({
        ipHash: hash,
        createdAt: { $gte: new Date(Date.now() - RATE_WINDOW_MS) },
      });
    } catch (error) {
      dbAvailable = false;
      console.error("MongoDB rate limit lookup failed; using in-memory rate limiting", error instanceof Error ? error.message : "Unknown error");
    }
  }
  if (!dbAvailable) recentCount = countMemoryRequests(hash);
  if (recentCount >= RATE_LIMIT) {
    await saveLog(dbAvailable, { url: parsed.url.toString(), platform: parsed.platform, status: "failed", errorCode: "RATE_LIMITED", ipHash: hash });
    return responseError("RATE_LIMITED", "Too many requests. Try again soon.", 429);
  }
  addMemoryRequest(hash);

  const log = await saveLog(dbAvailable, { url: parsed.url.toString(), platform: parsed.platform, status: "requested", ipHash: hash });
  let data: VideoInfo;
  if (process.env.USE_MOCK === "true") {
    await new Promise((resolve) => setTimeout(resolve, 800));
    data = mockVideoInfo(parsed.platform);
  } else {
    try {
      data = await backendInfo(parsed.url.toString());
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === "AbortError";
      if (log) await Download.findByIdAndUpdate(log._id, { status: "failed", errorCode: isTimeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_ERROR" }).catch(() => undefined);
      return responseError(isTimeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_ERROR", isTimeout ? "The upstream service timed out." : "The upstream service failed.", isTimeout ? 504 : 502);
    }
  }

  if (log) await Download.findByIdAndUpdate(log._id, { status: "success", title: data.title }).catch((error) => {
    console.error("MongoDB success log update failed", error instanceof Error ? error.message : "Unknown error");
  });
  const body: ApiResponse = { ok: true, data };
  return NextResponse.json(body);
}
