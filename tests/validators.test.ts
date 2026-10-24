import { describe, expect, it } from "vitest";
import { parseMediaUrl } from "@/lib/validators";

describe("parseMediaUrl", () => {
  it.each([
    ["https://youtube.com.evil.com/watch?v=x", "UNSUPPORTED_PLATFORM"],
    ["https://user:pass@youtube.com/watch?v=x", "INVALID_URL"],
    ["https://youtube.com:443/watch?v=x", "INVALID_URL"],
    ["https://192.168.1.1/video", "INVALID_URL"],
    ["http://youtube.com/watch?v=x", "INVALID_URL"],
    ["https://example.com/video", "UNSUPPORTED_PLATFORM"],
  ])("rejects %s", (url, code) => expect(parseMediaUrl(url)).toMatchObject({ code }));

  it("accepts an exact supported hostname", () => {
    expect(parseMediaUrl("https://www.youtube.com/watch?v=x")).toMatchObject({ platform: "YouTube" });
  });
});
