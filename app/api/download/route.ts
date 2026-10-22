import { NextRequest, NextResponse } from "next/server";
import { parseMediaUrl } from "@/lib/validators";

const N8N_EXTRACT_URL =
  process.env.N8N_WEBHOOK_URL ?? "http://localhost:5678/webhook/api/download";
const REQUEST_TIMEOUT_MS = 15_000;

interface DownloadRequest {
  url: string;
}

interface DownloadSuccessResponse {
  success: true;
  downloadUrl: string;
}

interface DownloadErrorResponse {
  success: false;
  error: string;
}

interface N8nResponse {
  url?: unknown;
  downloadUrl?: unknown;
  success?: unknown;
  error?: unknown;
  message?: unknown;
}

function getResponseObject(payload: unknown): N8nResponse | null {
  if (Array.isArray(payload)) {
    return payload.length > 0 && payload[0] && typeof payload[0] === "object"
      ? (payload[0] as N8nResponse)
      : null;
  }

  return payload && typeof payload === "object" ? (payload as N8nResponse) : null;
}

function errorResponse(message: string, status: number) {
  const body: DownloadErrorResponse = { success: false, error: message };
  return NextResponse.json(body, { status });
}

function getDownstreamError(payload: unknown): string {
  const rawMessage =
    typeof payload === "string"
      ? payload.trim()
      : getResponseObject(payload)?.message;

  if (typeof rawMessage === "string" && rawMessage.trim()) {
    if (rawMessage.toLowerCase().includes("unused respond to webhook")) {
      return "n8n is configured incorrectly: set the Webhook node's Respond setting to “Using Respond to Webhook Node”, then activate the workflow.";
    }
    return rawMessage.trim();
  }

  const response = getResponseObject(payload);
  if (response) {
    if (typeof response.error === "string" && response.error.trim()) return response.error.trim();
    if (typeof response.message === "string" && response.message.trim()) return response.message.trim();
  }

  return "The automation service could not extract a download URL.";
}

function getDownloadUrl(payload: unknown): string | null {
  const response = getResponseObject(payload);
  if (!response) return null;

  const candidate = response.url ?? response.downloadUrl;
  return typeof candidate === "string" && candidate.trim() ? candidate.trim() : null;
}

export async function POST(request: NextRequest) {
  let body: Partial<DownloadRequest>;

  try {
    body = (await request.json()) as Partial<DownloadRequest>;
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  if (typeof body.url !== "string" || !body.url.trim()) {
    return errorResponse("A valid url string is required.", 400);
  }

  const parsed = parseMediaUrl(body.url.trim());
  if ("code" in parsed) {
    return errorResponse(parsed.message, 400);
  }
  const validatedUrl = body.url.trim();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(N8N_EXTRACT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: validatedUrl }),
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") ?? "";
    const payload: unknown = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      if (response.status === 404) {
        return errorResponse(
          "The n8n webhook is not registered. Activate the workflow and use its Production URL, or set N8N_WEBHOOK_URL to the correct webhook URL.",
          502,
        );
      }
      return errorResponse(getDownstreamError(payload), 502);
    }

    const downloadUrl = getDownloadUrl(payload);

    if (!downloadUrl) {
      return errorResponse(getDownstreamError(payload), 502);
    }

    const result: DownloadSuccessResponse = { success: true, downloadUrl };
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return errorResponse("The automation service timed out.", 504);
    }

    console.error("Download extraction request failed", error instanceof Error ? error.message : "Unknown error");
    return errorResponse("The automation service is unavailable.", 502);
  } finally {
    clearTimeout(timeoutId);
  }
}
