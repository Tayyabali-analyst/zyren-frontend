import "server-only";

import { randomBytes } from "node:crypto";

export type ServerConfig = {
  backendUrl: string;
  apiKey: string;
  useMock: boolean;
  ipSalt: string;
  trustProxyHeaders: boolean;
  mongodbUri?: string;
};

let developmentSalt: string | undefined;

export function getServerConfig(): ServerConfig | { missing: string[] } {
  const missing: string[] = [];
  const backendUrl = process.env.BACKEND_URL ?? "";
  const apiKey = process.env.API_KEY ?? "";
  if (process.env.NODE_ENV === "production") {
    if (!backendUrl) missing.push("BACKEND_URL");
    if (!process.env.IP_SALT) missing.push("IP_SALT");
  }
  if (!apiKey && process.env.USE_MOCK !== "true") missing.push("API_KEY");
  if (missing.length) return { missing };
  if (!developmentSalt) developmentSalt = randomBytes(32).toString("hex");
  return {
    backendUrl,
    apiKey,
    useMock: process.env.USE_MOCK === "true",
    ipSalt: process.env.IP_SALT ?? developmentSalt,
    trustProxyHeaders: process.env.TRUST_PROXY_HEADERS === "true",
    mongodbUri: process.env.MONGODB_URI || undefined,
  };
}
