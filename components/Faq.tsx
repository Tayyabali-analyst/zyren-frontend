const questions = [
  ["Which platforms are supported?", "YouTube videos and Shorts, Instagram Reels, TikTok Reels, and Facebook Reels."],
  ["Why might a link fail?", "A link may be private, removed, malformed, or from a platform or page type that is not supported."],
  ["What are the download limits?", "Videos must be 30 minutes or shorter and the prepared file must be no larger than 500 MB. Available formats depend on the source."],
  ["How long does my download link work?", "The temporary download link expires after 10 minutes. Prepare the file again if it expires before you download it."],
  ["Does the app keep my download history?", "The recent list is stored in this browser and contains the title, platform, and date, not the source URL. Prepared files are temporary and are cleaned up automatically."],
  ["Can I download anything?", "Only download content you own or have permission to download, and follow the platform’s terms and applicable laws."],
];

export default function Faq() {
  return (
    <section className="content-section faq-section" id="faq" aria-labelledby="faq-title" data-animate>
      <div className="section-intro">
        <p className="eyebrow">FAQ</p>
        <h2 id="faq-title">A few helpful answers.</h2>
      </div>
      <div className="faq-list">
        {questions.map(([question, answer], index) => (
          <details key={question} data-stagger style={{ "--stagger-index": index } as CSSProperties}>
            <summary>{question}<span aria-hidden="true">+</span></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
import type { CSSProperties } from "react";
