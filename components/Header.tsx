import Link from "next/link";
import ThemeSwitcher from "./ThemeSwitcher";

export default function Header() {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Zyren Nox home">
        <span className="brand-symbol" aria-hidden="true">
          Z
        </span>
        <span>Zyren_Nox</span>
      </Link>
      <nav className="section-nav" aria-label="Section navigation">
        <a href="#how-it-works">How it works</a>
        <a href="#features">Features</a>
        <a href="#faq">FAQ</a>
      </nav>
      <ThemeSwitcher />
    </header>
  );
}
