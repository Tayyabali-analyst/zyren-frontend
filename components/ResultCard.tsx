"use client";

import { useEffect, useState } from "react";
import type { DownloadAction, DownloadState } from "@/hooks/useDownloader";

type Props = { state: DownloadState; dispatch: (action: DownloadAction) => void; onPrepare: () => void; onCancel: () => void; headingRef: React.RefObject<HTMLHeadingElement | null> };

function duration(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
function size(bytes?: number) { return bytes === undefined ? null : `${Math.round(bytes / 1_000_000)} MB`; }

export default function ResultCard({ state, dispatch, onPrepare, onCancel, headingRef }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (state.status !== "ready") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [state.status]);
  if (state.status === "idle" || state.status === "error") return null;
  if (state.status === "checking") return <section className="result-card" aria-live="polite">Checking your link...</section>;
  if (state.status === "preparing") return <section className="result-card" aria-live="polite"><h2>Preparing your file</h2><p>Elapsed: {state.elapsed}s</p><button type="button" onClick={onCancel}>Cancel</button></section>;
  if (state.status === "choosing" || state.status === "expired") return <section className="result-card" aria-labelledby="result-title" data-animate>
    <img className="thumbnail" src={state.info.thumbnail} alt="" />
    <h2 id="result-title" ref={headingRef} tabIndex={-1}>{state.info.title}</h2>
    <p className="result-platform">{state.info.platform} · {duration(state.info.durationSec)}</p>
    <div className="format-list">{state.info.formats.map((format) => <label className="format-row" key={format.id}><span><input type="radio" name="format" checked={state.selectedFormatId === format.id} onChange={() => dispatch({ type: "choosing", info: state.info, selectedFormatId: format.id })} /> {format.label} ({format.ext})</span>{size(format.sizeBytes) && <span>{size(format.sizeBytes)}</span>}</label>)}</div>
    <button className="download-button" type="button" onClick={onPrepare}>{state.status === "expired" ? "Prepare again" : "Prepare"}</button>
  </section>;
  const expires = new Date(state.prepared.expiresAt).getTime();
  const remaining = Math.max(0, Math.ceil((expires - now) / 1000));
  if (remaining === 0) return <section className="result-card" aria-live="polite"><p>This link has expired.</p><button className="download-button" type="button" onClick={() => dispatch({ type: "expired" })}>Prepare again</button></section>;
  return <section className="result-card" aria-labelledby="result-title" data-animate><h2 id="result-title" ref={headingRef} tabIndex={-1}>Your file is ready</h2><p>{state.prepared.filename}</p><p className="download-help">Link expires in {remaining}s.</p><button className="download-button" type="button" onClick={() => window.location.assign(state.prepared.downloadUrl)}>Download file</button></section>;
}
