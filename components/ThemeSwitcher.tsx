"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme, type Theme } from "./ThemeProvider";

const options: Array<{ value: Theme; label: string }> = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "hacker", label: "Hacker" },
  { value: "genz", label: "Gen Z" },
  { value: "retro", label: "Retro" },
];

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = options.find((option) => option.value === theme) ?? options[0];

  useEffect(() => {
    // The label must stay constant through hydration; browser-only theme details follow.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    function closeOnOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const themeLabel = mounted ? `Theme: ${active.label}` : "Change theme";

  function moveFocus(index: number) {
    const nextIndex = (index + options.length) % options.length;
    optionRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="theme-switcher" ref={menuRef}>
      <button
        ref={triggerRef}
        className="theme-trigger"
        type="button"
        aria-label={themeLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        title={themeLabel}
        onClick={() => setOpen((isOpen) => !isOpen)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => optionRefs.current[options.findIndex((option) => option.value === theme)]?.focus());
          }
        }}
      >
        <span className="active-theme-swatch" aria-hidden="true" />
        <span className="theme-chevron" aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div className="theme-menu" role="menu" aria-label="Themes">
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => { optionRefs.current[index] = element; }}
              className="theme-option"
              type="button"
              role="menuitemradio"
              aria-checked={theme === option.value}
              onClick={() => { setTheme(option.value); setOpen(false); triggerRef.current?.focus(); }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") { event.preventDefault(); moveFocus(index + 1); }
                if (event.key === "ArrowUp") { event.preventDefault(); moveFocus(index - 1); }
                if (event.key === "Home") { event.preventDefault(); moveFocus(0); }
                if (event.key === "End") { event.preventDefault(); moveFocus(options.length - 1); }
              }}
            >
              <span className={`option-swatch option-swatch-${option.value}`} aria-hidden="true" />
              <span>{option.label}</span>
              {theme === option.value && <span className="theme-check" aria-label="Active theme">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
