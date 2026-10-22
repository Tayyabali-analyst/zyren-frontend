"use client";

import { useState } from "react";
import type { Platform } from "@/lib/api";

type ResultCardProps = {
  downloadUrl: string | null;
  platform: Platform | null;
  loading?: boolean;
};

export default function ResultCard({
  downloadUrl,
  platform,
  loading = false,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <section className="result-card skeleton-card" aria-label="Extracting download link" aria-live="polite">
        <div className="skeleton skeleton-heading" />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-link" />
      </section>
    );
  }

  if (!downloadUrl) return null;
  const resolvedDownloadUrl = downloadUrl;
  const downloadProxyUrl = `/api/download/file?url=${encodeURIComponent(resolvedDownloadUrl)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(resolvedDownloadUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="result-card" aria-labelledby="result-title" data-animate>
      <div className="result-heading">
        <span className="result-label">Link ready</span>
        {platform && <span className="platform-badge">{platform}</span>}
      </div>
      <h2 id="result-title">Your direct download URL</h2>
      <p className="result-platform">This link points directly to the extracted media stream.</p>
      <div className="download-link-box">
        <a href={resolvedDownloadUrl} target="_blank" rel="noopener noreferrer">
          {resolvedDownloadUrl}
        </a>
        <button className="row-download-button" type="button" onClick={copyLink}>
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <a className="download-button" href={downloadProxyUrl}>
        Download file
      </a>
      <p className="download-help">
        The file is streamed through this site and saved directly to your device.
      </p>
    </section>
  );
}
