export type Platform = "YouTube" | "Instagram" | "TikTok" | "Facebook";

export type FormatInfo = {
  id: string;
  label: string;
  ext: "mp4" | "mp3";
  sizeBytes?: number;
};

export type VideoInfo = {
  title: string;
  thumbnail: string;
  durationSec: number;
  platform: Platform;
  formats: FormatInfo[];
};

export type ErrorCode =
  | "INVALID_URL"
  | "UNSUPPORTED_PLATFORM"
  | "RATE_LIMITED"
  | "UPSTREAM_TIMEOUT"
  | "UPSTREAM_ERROR"
  | "SERVER_MISCONFIGURED";

export type ApiResponse =
  | { ok: true; data: VideoInfo }
  | { ok: false; error: { code: ErrorCode; message: string } };
