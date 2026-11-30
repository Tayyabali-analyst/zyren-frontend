import { describe, expect, it } from "vitest";
import { bestFormat, downloaderReducer, type DownloadState } from "@/hooks/useDownloader";
import type { VideoInfo } from "@/types/api";

const info: VideoInfo = {
  title: "Example", thumbnail: "https://img.example/test.jpg", durationSec: 60, platform: "YouTube",
  formats: [
    { id: "720", label: "MP4 720p", ext: "mp4", sizeBytes: 10 },
    { id: "480", label: "MP4 480p", ext: "mp4", sizeBytes: 5 },
  ],
};

describe("downloaderReducer", () => {
  it("selects the best MP4 up to 720p and never prefers MP3", () => {
    expect(bestFormat([
      { id: "1080", label: "MP4 1080p", ext: "mp4" },
      { id: "720", label: "MP4 720p", ext: "mp4" },
      { id: "mp3", label: "MP3", ext: "mp3" },
    ])).toBe("720");
    expect(bestFormat([
      { id: "1080", label: "MP4 1080p", ext: "mp4" },
      { id: "mp3", label: "MP3", ext: "mp3" },
    ])).toBe("1080");
    expect(bestFormat([{ id: "mp3", label: "MP3", ext: "mp3" }])).toBe("mp3");
  });

  it("transitions through checking, choosing, preparing, and ready", () => {
    let state: DownloadState = { status: "idle", url: "https://youtube.com/watch?v=x" };
    state = downloaderReducer(state, { type: "checking" });
    state = downloaderReducer(state, { type: "choosing", info, selectedFormatId: "480" });
    state = downloaderReducer(state, { type: "preparing" });
    state = downloaderReducer(state, { type: "ready", prepared: { fileId: "f", filename: "x.mp4", downloadUrl: "https://cdn.example/x", expiresAt: new Date(Date.now() + 60_000).toISOString() } });
    expect(state.status).toBe("ready");
    state = downloaderReducer(state, { type: "expired" });
    expect(state).toMatchObject({ status: "expired", selectedFormatId: "480" });
  });
});
