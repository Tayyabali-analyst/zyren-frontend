"use client";

import { useEffect, useState } from "react";
import type { DownloadAction, DownloadState } from "@/hooks/useDownloader";

type Props = { state: DownloadState; dispatch: (action: DownloadAction) => void; onPrepare: () => void; onCancel: () => void; headingRef: React.RefObject<HTMLHeadingElement | null> };

function duration(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
function size(bytes?: number) {
  if (bytes === undefined) return null;
  const formatted = bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1_000))} KB`
    : `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `Est. ${formatted}`;
}

export default function ResultCard({ state, dispatch, onPrepare, onCancel, headingRef }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (state.status !== "ready") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [state.status]);
  if (state.status === "idle" || state.status === "error") return null;
  if (state.status === "checking") return <section className="result-card status-card" aria-live="polite"><span className="status-icon status-spinner" aria-hidden="true" /><div><p className="result-label">STEP 1 OF 2</p><h2>Checking your link</h2><p>Finding the best available formats...</p></div></section>;
  if (state.status === "preparing") return <section className="result-card status-card" aria-live="polite"><span className="status-icon status-spinner" aria-hidden="true" /><div><p className="result-label">STEP 2 OF 2</p><h2>Preparing your file</h2><p>Elapsed <strong>{state.elapsed}s</strong> · This can take up to two minutes.</p><div className="progress-track"><span /></div><button className="secondary-button" type="button" onClick={onCancel}>Cancel</button></div></section>;
  if (state.status === "choosing" || state.status === "expired") return <section className="result-card" aria-labelledby="result-title" data-animate>
    <div className="thumbnail-wrap"><img className="thumbnail" src={state.info.thumbnail} alt="" /><span className="thumbnail-overlay">{state.info.platform}</span></div>
    <h2 id="result-title" ref={headingRef} tabIndex={-1}>{state.info.title}</h2>
    <p className="result-platform">{state.info.platform} · {duration(state.info.durationSec)}</p>
    {state.info.formats.length > 0
      ? <div className="format-list"><p className="format-heading">Choose a format</p>{state.info.formats.map((format) => <label className={`format-row ${state.selectedFormatId === format.id ? "format-row-selected" : ""}`} key={format.id}><span className="format-name"><input type="radio" name="format" checked={state.selectedFormatId === format.id} onChange={() => dispatch({ type: "choosing", info: state.info, selectedFormatId: format.id })} /><span><strong>{format.label}</strong><small>{format.ext.toUpperCase()} file</small></span></span>{size(format.sizeBytes) && <span className="format-size">{size(format.sizeBytes)}</span>}</label>)}</div>
      : <p className="input-help" role="status">No downloadable formats were found for this link. Try another public video.</p>}
    <button className="download-button primary-action" type="button" onClick={onPrepare} disabled={state.info.formats.length === 0}>{state.status === "expired" ? "Prepare again" : "Prepare download"} <span aria-hidden="true">→</span></button>
  </section>;
  const expires = new Date(state.prepared.expiresAt).getTime();
  const remaining = Math.max(0, Math.ceil((expires - now) / 1000));
  if (remaining === 0) return <section className="result-card status-card" aria-live="polite"><span className="status-icon" aria-hidden="true">↻</span><div><p className="result-label">LINK EXPIRED</p><h2>Ready when you are</h2><p>Generate a fresh download link to continue.</p><button className="download-button primary-action" type="button" onClick={() => dispatch({ type: "expired" })}>Prepare again <span aria-hidden="true">→</span></button></div></section>;
  return <section className="result-card ready-card" aria-labelledby="result-title" data-animate><div className="ready-icon" aria-hidden="true">✓</div><p className="result-label">DOWNLOAD READY</p><h2 id="result-title" ref={headingRef} tabIndex={-1}>Your file is ready</h2><p className="filename">{state.prepared.filename}</p><p className="download-help">Your secure link expires in <strong>{remaining}s</strong>.</p><button className="download-button primary-action" type="button" onClick={() => window.location.assign(state.prepared.downloadUrl)}>Download file <span aria-hidden="true">↓</span></button></section>;
}
