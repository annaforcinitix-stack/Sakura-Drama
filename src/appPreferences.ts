import { useEffect, useState } from "react";
import type { TitleLanguage } from "./catalogData";

export function useAppPreferences() {
  const [reading, setReading] = useState<{ large: boolean; contrast: boolean; reduced: boolean }>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("sakura_accessibility") || "{}");
      return { large: stored?.large === true, contrast: stored?.contrast === true, reduced: stored?.reduced === true };
    } catch { return { large: false, contrast: false, reduced: false }; }
  });
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-sakura-large", reading.large);
    root.toggleAttribute("data-sakura-contrast", reading.contrast);
    root.toggleAttribute("data-sakura-reduced", reading.reduced);
    try { localStorage.setItem("sakura_accessibility", JSON.stringify(reading)); } catch {}
  }, [reading]);
  const [automaticReviewTranslation, setAutomaticReviewTranslation] = useState(() =>
    localStorage.getItem("sakura:auto-review-translation") === "on");
  const [titleLanguage, setTitleLanguage] = useState<TitleLanguage>(() => {
    try {
      const language = localStorage.getItem("sakura_title_language");
      return language === "italian" || language === "original" ? language : "international";
    } catch { return "international"; }
  });
  const [theme, setTheme] = useState(() => {
    try { const value = localStorage.getItem("sakura_theme"); return value === "night" || value === "day" ? value : "system"; } catch { return "day"; }
  });
  useEffect(() => {
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const night = theme === "night" || (theme === "system" && scheme.matches);
      document.documentElement.dataset.sakuraTheme = night ? "night" : "day";
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", night ? "#201622" : "#54213f");
    };
    applyTheme();
    if (theme === "system") scheme.addEventListener("change", applyTheme);
    try { localStorage.setItem("sakura_theme", theme); } catch { /* The theme still applies for this session. */ }
    return () => scheme.removeEventListener("change", applyTheme);
  }, [theme]);

  return {
    reading, setReading,
    automaticReviewTranslation, setAutomaticReviewTranslation,
    titleLanguage, setTitleLanguage,
    theme, setTheme,
  };
}
