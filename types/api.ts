export type Platform = "YouTube" | "Instagram" | "TikTok" | "Facebook";

export type FormatInfo = {
  id: string;
  label: string;
  ext: string;
  sizeBytes?: number;
};

export type VideoInfo = {
  title: string;
  thumbnail: string;
  durationSec: number;
  platform: Platform;
  formats: FormatInfo[];
};

export type PrepareInfo = {
  fileId: string;
  filename: string;
  downloadUrl: string;
  expiresAt: string;
};

export type ErrorCode =
  | "INVALID_URL"
  | "UNSUPPORTED_PLATFORM"
  | "RATE_LIMITED"
  | "BUSY"
  | "CONTENT_UNAVAILABLE"
  | "TOO_LONG"
  | "TOO_LARGE"
  | "UPSTREAM_TIMEOUT"
  | "UPSTREAM_ERROR"
  | "SERVER_MISCONFIGURED"
  | "NETWORK"
  | "CLIENT_TIMEOUT"
  | "UNAUTHORIZED";

export type ApiError = {
  code: ErrorCode;
  message: string;
  hint?: string;
  retryAfterSec?: number;
};

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
