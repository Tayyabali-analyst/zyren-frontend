"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { errorMessages } from "@/lib/errors";
import { useDownloader } from "@/hooks/useDownloader";
import ResultCard from "./ResultCard";
import RecentList, { addRecent } from "./RecentList";

export default function LinkForm() {
  const [url, setUrl] = useState("");
  const [pasteNotice, setPasteNotice] = useState("");
  const { state, dispatch, reset, check, prepare, cancel } = useDownloader();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const savedFileRef = useRef<string | null>(null);
  useEffect(() => {
    if (state.status === "ready" && savedFileRef.current !== state.prepared.fileId) {
      savedFileRef.current = state.prepared.fileId;
      headingRef.current?.focus();
      addRecent({ title: state.info.title, platform: state.info.platform });
    }
  }, [state]);
  function submit(event: FormEvent) { event.preventDefault(); void check(url); }
  async function paste() {
    try { const value = await navigator.clipboard.readText(); setUrl(value); setPasteNotice("Link pasted. Checking it now."); void check(value); }
    catch { setPasteNotice("Clipboard access was unavailable. Paste the link manually."); }
  }
  const errorState = state.status === "error" ? state : null;
  const error = errorState ? errorMessages[errorState.code] : null;
  return <div className="form-area">
    <form className="link-form" onSubmit={submit} noValidate>
      <label htmlFor="media-url">Media link</label>
      <div className="input-card"><div className="input-row">
        <input id="media-url" type="url" inputMode="url" autoComplete="url" value={url} onChange={(event) => { setUrl(event.target.value); reset(event.target.value); }} placeholder="Paste a YouTube, Instagram, TikTok, or Facebook link" aria-describedby="url-help url-error" />
        {url && <button className="icon-button" type="button" onClick={() => { setUrl(""); reset(""); }} aria-label="Clear link">×</button>}
        <button className="paste-button" type="button" onClick={() => void paste()}>Paste</button>
        <button className="submit-button" type="submit" disabled={state.status === "checking" || state.status === "preparing"}>{state.status === "checking" ? "Checking..." : "Download"}</button>
      </div></div>
      <p className="input-help" id="url-help">We&apos;ll identify the platform before showing format options.</p>
      <p className="service-note">Public links only · Up to 30 minutes or 500 MB · Download links expire after 10 minutes</p>
      <div className="form-feedback" aria-live="polite" id="url-error">
        {pasteNotice && <p className="notice-message">{pasteNotice}</p>}
        {error && <div className="error-panel" role="alert"><p className="error-message">{error.message}</p><p className="error-hint">{error.hint}{errorState?.retryAfterSec ? ` Try again in ${errorState.retryAfterSec} seconds.` : ""}</p>{errorState?.code !== "INVALID_URL" && <button className="text-button" type="button" onClick={() => void check(url)}>Retry</button>}</div>}
      </div>
    </form>
    <ResultCard state={state} dispatch={dispatch} onPrepare={() => void prepare()} onCancel={cancel} headingRef={headingRef} />
    <RecentList />
  </div>;
}
