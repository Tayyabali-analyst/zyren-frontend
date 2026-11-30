import { describe, expect, it } from "vitest";
import { errorMessages } from "@/lib/errors";
import type { ErrorCode } from "@/types/api";

describe("error messages", () => {
  it("covers every contract code", () => {
    const codes: ErrorCode[] = [
      "INVALID_URL", "UNSUPPORTED_PLATFORM", "RATE_LIMITED", "BUSY", "CONTENT_UNAVAILABLE",
      "TOO_LONG", "TOO_LARGE", "UPSTREAM_TIMEOUT", "UPSTREAM_ERROR", "SERVER_MISCONFIGURED",
      "NETWORK", "CLIENT_TIMEOUT", "UNAUTHORIZED",
    ];
    for (const code of codes) expect(errorMessages[code].message).toBeTruthy();
  });
});
