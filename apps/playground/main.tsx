import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { FileManager } from "@folio/react";
import "@folio/react/style.css";
import { catalogs, createI18n, type Catalogs } from "@folio/locales";
import { initial } from "./sample";

declare const EXTRA_CATALOGS: Catalogs;
const languages = { ...catalogs, ...EXTRA_CATALOGS };
const storageKey = "folio.locale";

function initialLanguage() {
  try {
    const code = localStorage.getItem(storageKey);
    if (code && Object.hasOwn(languages, code)) return code;
  } catch {
    // Storage may be disabled in local file viewers.
  }
  return "en";
}

function Playground() {
  const [language, setLanguage] = useState(initialLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = createI18n(language, languages).t("pageTitle");
  }, [language]);
  function changeLanguage(code: string) {
    setLanguage(code);
    try {
      localStorage.setItem(storageKey, code);
    } catch {
      // The selection still lasts for this tab.
    }
  }
  return (
    <FileManager
      initialFiles={initial}
      translations={languages}
      locale={language}
      onLocaleChange={changeLanguage}
      globalShortcuts
      showDemoInfo
    />
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Playground />);
