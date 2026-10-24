import { describe, expect, it } from "vitest";
import { downloaderReducer, type DownloadState } from "@/hooks/useDownloader";
import type { VideoInfo } from "@/types/api";

const info: VideoInfo = {
  title: "Example", thumbnail: "https://img.example/test.jpg", durationSec: 60, platform: "YouTube",
  formats: [{ id: "720", label: "MP4 720p", ext: "mp4", sizeBytes: 10 }],
};

describe("downloaderReducer", () => {
  it("transitions through checking, choosing, preparing, and ready", () => {
    let state: DownloadState = { status: "idle", url: "https://youtube.com/watch?v=x" };
    state = downloaderReducer(state, { type: "checking" });
    state = downloaderReducer(state, { type: "choosing", info, selectedFormatId: "720" });
    state = downloaderReducer(state, { type: "preparing" });
    state = downloaderReducer(state, { type: "ready", prepared: { fileId: "f", filename: "x.mp4", downloadUrl: "https://cdn.example/x", expiresAt: new Date(Date.now() + 60_000).toISOString() } });
    expect(state.status).toBe("ready");
  });
});
