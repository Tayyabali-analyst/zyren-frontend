import type { ErrorCode } from "@/types/api";

export const errorMessages: Record<ErrorCode, { message: string; hint: string }> = {
  INVALID_URL: { message: "That link is not valid.", hint: "Use an HTTPS link from a supported platform." },
  UNSUPPORTED_PLATFORM: { message: "That platform is not supported.", hint: "Try YouTube, Instagram, TikTok, or Facebook." },
  RATE_LIMITED: { message: "You have made too many requests.", hint: "Please wait a little before trying again." },
  BUSY: { message: "The downloader is busy right now.", hint: "Please retry in a moment." },
  CONTENT_UNAVAILABLE: { message: "That media is unavailable.", hint: "Check that the link is public and try again." },
  TOO_LONG: { message: "That media is too long.", hint: "Choose a shorter video." },
  TOO_LARGE: { message: "That file is too large.", hint: "Choose a lower quality or shorter video." },
  UPSTREAM_TIMEOUT: { message: "The media service took too long to respond.", hint: "Please retry shortly." },
  UPSTREAM_ERROR: { message: "The media service is temporarily unavailable.", hint: "Please retry shortly." },
  SERVER_MISCONFIGURED: { message: "The download service is not configured.", hint: "Please try again later." },
  NETWORK: { message: "The service could not be reached.", hint: "Check your connection and retry." },
  CLIENT_TIMEOUT: { message: "The request took too long.", hint: "Please retry." },
  UNAUTHORIZED: { message: "The download service rejected the request.", hint: "Check that the frontend and backend API keys match." },
};

export function friendlyError(code: ErrorCode) {
  return errorMessages[code];
}
