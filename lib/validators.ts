import type { ErrorCode, Platform } from "@/types/api";

const hostnamePlatforms: Record<string, Platform> = {
  "youtube.com": "YouTube",
  "www.youtube.com": "YouTube",
  "m.youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "instagram.com": "Instagram",
  "www.instagram.com": "Instagram",
  "tiktok.com": "TikTok",
  "www.tiktok.com": "TikTok",
  "vm.tiktok.com": "TikTok",
  "facebook.com": "Facebook",
  "www.facebook.com": "Facebook",
  "m.facebook.com": "Facebook",
  "fb.watch": "Facebook",
};

export type ParsedMediaUrl = { platform: Platform; url: URL };
export type MediaUrlError = { code: Extract<ErrorCode, "INVALID_URL" | "UNSUPPORTED_PLATFORM">; message: string };

export function parseMediaUrl(input: string): ParsedMediaUrl | MediaUrlError {
  if (!input || input.length > 2048) {
    return { code: "INVALID_URL", message: "The URL must be 2048 characters or fewer." };
  }

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return { code: "INVALID_URL", message: "Enter a valid URL." };
  }
  const authority = input.slice("https://".length).split(/[/?#]/, 1)[0];
  const explicitPort = /:\d+$/.test(authority);

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    explicitPort ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname) ||
    url.hostname.includes(":")
  ) {
    return { code: "INVALID_URL", message: "Use an HTTPS URL without credentials, ports, or IP addresses." };
  }

  const platform = hostnamePlatforms[url.hostname.toLowerCase()];
  if (!platform) {
    return { code: "UNSUPPORTED_PLATFORM", message: "That platform is not supported." };
  }

  return { platform, url };
}
