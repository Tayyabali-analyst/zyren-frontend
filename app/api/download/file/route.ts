import { NextRequest, NextResponse } from "next/server";

const REQUEST_TIMEOUT_MS = 30_000;

function getFileName(contentDisposition: string | null): string {
  const match = contentDisposition?.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
  const fileName = match?.[1] ? decodeURIComponent(match[1].replace(/"/g, "")) : "download";
  return fileName.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_") || "download";
}

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("url");
  if (!target) {
    return NextResponse.json({ error: "A download URL is required." }, { status: 400 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(target);
  } catch {
    return NextResponse.json({ error: "The download URL is invalid." }, { status: 400 });
  }

  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:") {
    return NextResponse.json({ error: "The download URL must use HTTP or HTTPS." }, { status: 400 });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(targetUrl, {
      headers: { Accept: "video/*,audio/*,application/octet-stream;q=0.9,*/*;q=0.1" },
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      return NextResponse.json(
        { error: "The media server could not provide this download." },
        { status: 502 },
      );
    }

    const headers = new Headers();
    headers.set("Content-Type", response.headers.get("content-type") ?? "application/octet-stream");
    headers.set("Content-Disposition", `attachment; filename="${getFileName(response.headers.get("content-disposition"))}"`);
    const contentLength = response.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);

    return new NextResponse(response.body, { status: 200, headers });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "The download timed out." }, { status: 504 });
    }
    console.error("Media download request failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "The media download is unavailable." }, { status: 502 });
  } finally {
    clearTimeout(timeoutId);
  }
}
