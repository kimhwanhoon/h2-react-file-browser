import { useState } from "react";
import { FileBrowser, type Preferences } from "h2-react-file-browser";
import ar from "h2-react-file-browser/locales/ar";
import de from "h2-react-file-browser/locales/de";
import es from "h2-react-file-browser/locales/es";
import fr from "h2-react-file-browser/locales/fr";
import ja from "h2-react-file-browser/locales/ja";
import zhCN from "h2-react-file-browser/locales/zh-CN";
import { initial } from "./sample";
import type { Language } from "./examplePanels";

const translations = { ar, ja, "zh-CN": zhCN, es, fr, de };
const files = initial.map((file) =>
  file.id === "photo0"
    ? { ...file, name: "الهضاب 2026.jpg" }
    : file.id === "photo1"
      ? { ...file, name: "Casa Sol · مدريد.jpg" }
      : file,
);
function getPreferences(): Preferences | undefined {
  try {
    return { key: "h2fb:languages", storage: window.localStorage };
  } catch {
    return undefined;
  }
}

export function LanguageLab({ language }: { language: Language }) {
  const ko = language === "ko";
  const [direction, choose] = useState<"auto" | "ltr" | "rtl">("auto");
  const [preferences] = useState(getPreferences);
  return (
    <section className="integration-panel language-panel">
      <div className="example-title">
        <h2>{ko ? "언어와 읽기 방향" : "Languages and reading direction"}</h2>
        <div className="example-actions">
          {(["auto", "ltr", "rtl"] as const).map((value) => (
            <button
              key={value}
              aria-pressed={direction === value}
              onClick={() => choose(value)}
            >
              {value === "auto" ? (ko ? "자동" : "Auto") : value.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <p className="explanation">
        {ko
          ? "파일 브라우저에서 العربية를 선택해 보세요. 설정에서 기본 색상을 바꾸면 밝은 테마와 어두운 테마를 동시에 볼 수 있습니다."
          : "Choose العربية from the browser’s language menu to mirror the layout. Open Settings to preview colors in light and dark modes."}
      </p>
      <FileBrowser
        key={language}
        initialFiles={files}
        translations={translations}
        direction={direction}
        preferences={preferences}
        settings={{ themeEditor: true }}
      />
    </section>
  );
}
