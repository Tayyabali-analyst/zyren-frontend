import "server-only";

import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import connectMongoDB from "@/lib/mongodb";
import { Download } from "@/models/Download";
import { getServerConfig } from "@/lib/serverConfig";

const memoryRequests = new Map<string, number[]>();
let dbWarningLogged = false;

export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  return (!origin || origin === request.nextUrl.origin) && (!host || host === request.nextUrl.host);
}

export function clientIpHash(request: NextRequest, salt: string, trustProxy: boolean): string {
  const forwarded = trustProxy ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() : "local";
  return createHash("sha256").update(`${forwarded || "local"}:${salt}`).digest("hex");
}

function memoryCount(hash: string, windowMs: number) {
  const cutoff = Date.now() - windowMs;
  const values = (memoryRequests.get(hash) ?? []).filter((time) => time >= cutoff);
  memoryRequests.set(hash, values);
  return values;
}

export async function consumeRateLimit(hash: string, limit: number): Promise<boolean> {
  const config = getServerConfig();
  if ("missing" in config) return false;
  const windowMs = 60_000;
  if (config.mongodbUri) {
    try {
      await connectMongoDB();
      const count = await Download.countDocuments({ ipHash: hash, createdAt: { $gte: new Date(Date.now() - windowMs) } });
      if (count >= limit) return false;
      await Download.create({ platform: "unknown", status: "requested", ipHash: hash });
      return true;
    } catch (error) {
      if (!dbWarningLogged) {
        dbWarningLogged = true;
        console.error("MongoDB unavailable; using in-memory rate limiting", error instanceof Error ? error.message : "Unknown error");
      }
    }
  }
  const values = memoryCount(hash, windowMs);
  if (values.length >= limit) return false;
  values.push(Date.now());
  memoryRequests.set(hash, values);
  return true;
}
