"use client";

import { createContext, useContext, useState } from "react";

export type Theme = "dark" | "light" | "hacker" | "genz" | "retro";

const themes: Theme[] = ["dark", "light", "hacker", "genz", "retro"];
const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void } | null>(null);

function initialTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const currentTheme = document.documentElement.dataset.theme as Theme | undefined;
  return currentTheme && themes.includes(currentTheme) ? currentTheme : "dark";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);

  function setTheme(nextTheme: Theme) {
    setThemeState(nextTheme);
    localStorage.setItem("zyren-theme", nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
