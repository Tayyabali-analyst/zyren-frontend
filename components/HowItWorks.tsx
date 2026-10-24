const steps = [
  ["01", "Paste", "Add a link from one of the supported platforms."],
  ["02", "Choose format", "Pick the quality or audio format you need."],
  ["03", "Download", "Prepare your chosen quality, then download the finished file."],
];

export default function HowItWorks() {
  return (
    <section className="content-section" id="how-it-works" aria-labelledby="how-title" data-animate>
      <div className="section-intro">
        <p className="eyebrow">HOW IT WORKS</p>
        <h2 id="how-title">Three simple steps.</h2>
      </div>
      <div className="steps-grid">
        {steps.map(([number, title, description]) => (
          <article className="step-card" key={number} data-stagger>
            <span className="step-number">{number}</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
