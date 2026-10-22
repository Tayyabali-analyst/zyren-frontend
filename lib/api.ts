import type { ApiResponse, Platform as ApiPlatform } from "@/types/api";

export type Platform = ApiPlatform;
export type FormatOption = "MP4 1080p" | "MP4 720p" | "MP4 480p" | "MP3";
export type FormatInfo = { id: string; label: FormatOption; size: string };
export type VideoInfo = {
  title: string;
  thumbnail: string;
  duration: string;
  platform: Platform;
  formats: FormatInfo[];
};

const platformHosts: Record<string, Platform> = {
  "youtube.com": "YouTube", "www.youtube.com": "YouTube", "m.youtube.com": "YouTube", "youtu.be": "YouTube",
  "instagram.com": "Instagram", "www.instagram.com": "Instagram",
  "tiktok.com": "TikTok", "www.tiktok.com": "TikTok", "vm.tiktok.com": "TikTok",
  "facebook.com": "Facebook", "www.facebook.com": "Facebook", "m.facebook.com": "Facebook", "fb.watch": "Facebook",
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function formatSize(bytes?: number): string {
  if (!bytes) return "Size unavailable";
  return `${Math.round(bytes / 1_000_000)} MB`;
}

const friendlyErrors: Record<string, string> = {
  INVALID_URL: "Enter a valid HTTPS URL.",
  UNSUPPORTED_PLATFORM: "That platform is not supported yet. Try YouTube, Instagram, TikTok, or Facebook.",
  RATE_LIMITED: "Too many requests. Please try again soon.",
  UPSTREAM_TIMEOUT: "The preview service took too long to respond.",
  UPSTREAM_ERROR: "The preview service is temporarily unavailable.",
  SERVER_MISCONFIGURED: "The preview service is not configured yet. Please try again later.",
};

export async function fetchVideoInfo(url: string): Promise<VideoInfo> {
  const response = await fetch("/api/info", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const payload = (await response.json()) as ApiResponse;
  if (!payload.ok) throw new Error(friendlyErrors[payload.error.code] ?? "We could not preview that link.");
  return {
    title: payload.data.title,
    thumbnail: payload.data.thumbnail,
    duration: formatDuration(payload.data.durationSec),
    platform: payload.data.platform,
    formats: payload.data.formats.map((format) => ({
      id: format.id,
      label: format.label as FormatOption,
      size: formatSize(format.sizeBytes),
    })),
  };
}

export function detectPlatform(url: string): Platform {
  return platformHosts[new URL(url).hostname.toLowerCase()] ?? "Facebook";
}

export function isSupportedUrl(url: string): boolean {
  try {
    return Boolean(platformHosts[new URL(url).hostname.toLowerCase()]);
  } catch {
    return false;
  }
}
