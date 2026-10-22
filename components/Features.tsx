import type { CSSProperties } from "react";

const features = [
  ["Format choice", "Select video quality or audio from a clear list."],
  ["No sign-up", "Start with a link without creating an account."],
  ["Platform detection", "See which supported platform your link belongs to."],
  ["Quick preview", "Review a title and thumbnail before choosing a format."],
];

export default function Features() {
  return (
    <section className="content-section" id="features" aria-labelledby="features-title" data-animate>
      <div className="section-intro">
        <p className="eyebrow">BUILT FOR CLARITY</p>
        <h2 id="features-title">The useful bits, upfront.</h2>
      </div>
      <div className="features-grid">
        {features.map(([title, description], index) => (
          <article className="feature-card" key={title} data-stagger style={{ "--stagger-index": index } as CSSProperties}>
            <span className="feature-mark" aria-hidden="true">+</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
