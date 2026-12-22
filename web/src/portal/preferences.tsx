import { useEffect, useState } from "react";

type Language = "zh" | "en";
type Mode = "light" | "dark";
type LanguageChoice = Language | "auto";
type ModeChoice = Mode | "auto";
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  } // Embedded browsers may block storage.
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    return false;
  }
  return true;
}
function languageChoice(value: string | null): LanguageChoice {
  return value === "zh" || value === "en" ? value : "auto";
}
function modeChoice(value: string | null): ModeChoice {
  return value === "light" || value === "dark" ? value : "auto";
}
function hostLanguage(): Language {
  return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
}
export function usePreferences() {
  const [locale, setLocale] = useState(() =>
    languageChoice(read("lyco.language")),
  );
  const [theme, setTheme] = useState(() => modeChoice(read("lyco.mode")));
  const [host, setHost] = useState(hostLanguage);
  const [dark, setDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const language = locale === "auto" ? host : locale;
  const mode = theme === "auto" ? (dark ? "dark" : "light") : theme;
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      setHost(hostLanguage());
      setDark(media.matches);
    };
    sync();
    window.addEventListener("languagechange", sync);
    media.addEventListener("change", sync);
    return () => {
      window.removeEventListener("languagechange", sync);
      media.removeEventListener("change", sync);
    };
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = language === "zh" ? "zh-CN" : "en";
    return () => {
      root.lang = previous;
    };
  }, [language]);
  useEffect(() => {
    const root = document.documentElement;
    const previousMode = root.getAttribute("data-mode");
    if (theme === "auto") {
      root.removeAttribute("data-mode");
    } else {
      root.setAttribute("data-mode", theme);
    }
    return () => {
      if (previousMode === null) root.removeAttribute("data-mode");
      else root.setAttribute("data-mode", previousMode);
    };
  }, [theme]);
  return {
    language,
    mode,
    locale,
    theme,
    chooseLanguage(value: string) {
      const next = languageChoice(value);
      setLocale(next);
      save("lyco.language", next);
    },
    chooseMode(value: string) {
      const next = modeChoice(value);
      setTheme(next);
      save("lyco.mode", next);
    },
  };
}
export type PreferenceLabels = {
  language: string;
  theme: string;
  auto: string;
  dark: string;
  light: string;
  zh: string;
  en: string;
};
export function Preferences({
  state,
  labels,
}: {
  state: ReturnType<typeof usePreferences>;
  labels: PreferenceLabels;
}) {
  return (
    <div className="lyco-preferences">
      <select
        aria-label={labels.language}
        value={state.locale}
        onChange={(e) => state.chooseLanguage(e.target.value)}
      >
        <option value="auto">
          {labels.language} · {labels.auto}
        </option>
        <option lang="zh-CN" value="zh">
          {labels.zh}
        </option>
        <option lang="en" value="en">
          {labels.en}
        </option>
      </select>
      <select
        aria-label={labels.theme}
        value={state.theme}
        onChange={(e) => state.chooseMode(e.target.value)}
      >
        <option value="auto">
          {labels.theme} · {labels.auto}
        </option>
        <option value="light">{labels.light}</option>
        <option value="dark">{labels.dark}</option>
      </select>
    </div>
  );
}
