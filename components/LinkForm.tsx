"use client";

import { FormEvent, useState } from "react";
import { detectPlatform, isSupportedUrl, type Platform } from "@/lib/api";
import ResultCard from "./ResultCard";

type FormStatus = "idle" | "loading" | "success" | "error";
type Toast = { type: "success" | "error"; message: string } | null;

function validateUrl(value: string): string | null {
  if (!value.trim()) return "Paste a video link to get started.";
  try {
    const url = new URL(value.trim());
      if (url.protocol !== "https:") return "Use a valid HTTPS link.";
  } catch {
    return "Enter a valid URL, such as https://youtube.com/watch?v=...";
  }
  if (!isSupportedUrl(value.trim())) {
    return "That platform is not supported yet. Try YouTube, Instagram, TikTok, or Facebook.";
  }
  return null;
}

export default function LinkForm() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState("");
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  function updateUrl(value: string) {
    setUrl(value);
    setPlatform(validateUrl(value) === null ? detectPlatform(value.trim()) : null);
    if (status === "error") {
      setStatus("idle");
      setError("");
    }
  }

  async function pasteFromClipboard() {
    try {
      updateUrl(await navigator.clipboard.readText());
      setToast({ type: "success", message: "Link pasted from your clipboard." });
    } catch {
      setToast({ type: "error", message: "Clipboard access was unavailable. Paste the link manually." });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateUrl(url);
    if (validationError) {
      setStatus("error");
      setError(validationError);
      setDownloadUrl(null);
      setPlatform(null);
      setToast({ type: "error", message: validationError });
      return;
    }

    const cleanUrl = url.trim();
    setStatus("loading");
    setError("");
    setPlatform(detectPlatform(cleanUrl));
    setDownloadUrl(null);
    try {
      const response = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: cleanUrl }),
      });
      const payload: unknown = await response.json();

      if (!response.ok || !payload || typeof payload !== "object" || !("downloadUrl" in payload)) {
        const message =
          payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "We could not extract a download link. Please try again.";
        throw new Error(message);
      }

      const extractedUrl = payload.downloadUrl;
      if (typeof extractedUrl !== "string" || !extractedUrl.trim()) {
        throw new Error("The downloader returned an invalid link. Please try again.");
      }

      setDownloadUrl(extractedUrl);
      setStatus("success");
      setToast({ type: "success", message: "Your direct download link is ready." });
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "We could not preview that link. Please try again.";
      setStatus("error");
      setError(message);
      setToast({ type: "error", message });
    }
  }

  return (
    <div className="form-area">
      <form className="link-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="media-url">Media link</label>
        <div className="input-card">
          <div className="input-row">
            <input
              id="media-url"
              name="media-url"
              type="url"
              value={url}
              onChange={(event) => updateUrl(event.target.value)}
              placeholder="Paste a YouTube, Instagram, TikTok, or Facebook link"
              aria-describedby="url-help url-error"
              aria-invalid={status === "error"}
            />
            {url && <button className="icon-button" type="button" onClick={() => updateUrl("")} aria-label="Clear link">×</button>}
            <button className="paste-button" type="button" onClick={pasteFromClipboard}>Paste</button>
            <button className="submit-button" type="submit" disabled={status === "loading"}>
              {status === "loading" ? "Checking..." : "Download"}
            </button>
          </div>
          {platform && status !== "error" && <span className="live-platform-badge">{platform} detected</span>}
        </div>
        <p className="input-help" id="url-help">We&apos;ll identify the platform before showing format options.</p>
        <button className="sample-button" type="button" onClick={() => updateUrl("https://www.youtube.com/watch?v=demo123")}>
          Try a sample link
        </button>
        <div className="form-feedback" aria-live="polite" id="url-error">
          {error && <p className="error-message">{error}</p>}
        </div>
      </form>
      <ResultCard downloadUrl={downloadUrl} platform={platform} loading={status === "loading"} />
      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          {toast.message}
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}
