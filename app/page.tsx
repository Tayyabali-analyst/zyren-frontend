import Header from "@/components/Header";
import LinkForm from "@/components/LinkForm";
import PlatformChips from "@/components/PlatformChips";
import Footer from "@/components/Footer";
import HowItWorks from "@/components/HowItWorks";
import Features from "@/components/Features";
import Faq from "@/components/Faq";
import ThemeDecor from "@/components/ThemeDecor";
import MotionObserver from "@/components/MotionObserver";

export default function Home() {
  return (
    <div className="app-shell">
      <MotionObserver />
      <ThemeDecor />
      <Header />
      <main className="downloader-main">
        <section className="hero-panel" aria-labelledby="page-title">
          <p className="eyebrow">MEDIA DOWNLOADER</p>
          <h1 id="page-title">
            Save the moments
            <span>you want to keep.</span>
          </h1>
          <p className="hero-copy">
            Paste a public video link, choose MP4 quality or MP3, and prepare
            a temporary download. Preparation can take up to two minutes.
          </p>
          <LinkForm />
          <PlatformChips />
        </section>
        <HowItWorks />
        <Features />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
