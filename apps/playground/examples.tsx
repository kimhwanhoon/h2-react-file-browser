import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "h2-react-file-browser/style.css";
import "./examples.css";
import { Standalone, Controlled, copy, type Language } from "./examplePanels";
import { FeatureLab } from "./FeatureLab";
function Examples() {
  const [language, setLanguage] = useState<Language>("en");
  const [revision, reset] = useState(0);
  const [lab, setLab] = useState(false);
  const text = copy[language];
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = "H2 React File Browser · " + text.title;
  }, [language, text]);
  return (
    <div className="examples">
      <div className="examples-top">
        <h1>
          <span className="h2-mark" role="img" aria-label="H2" /> React File
          Browser <span>/</span> {text.title}
        </h1>
        <div className="example-actions">
          <button aria-pressed={!lab} onClick={() => setLab(false)}>
            {language === "en" ? "Compare" : "비교"}
          </button>
          <button aria-pressed={lab} onClick={() => setLab(true)}>
            {language === "en" ? "Configure" : "기능 설정"}
          </button>
        </div>
        <div className="example-actions">
          <button
            lang="en"
            aria-pressed={language === "en"}
            onClick={() => setLanguage("en")}
          >
            English
          </button>
          <button
            lang="ko"
            aria-pressed={language === "ko"}
            onClick={() => setLanguage("ko")}
          >
            한국어
          </button>
          <button onClick={() => reset((x) => x + 1)}>
            {lab ? (language === "en" ? "Reset" : "초기화") : text.reset}
          </button>
        </div>
      </div>
      {lab ? (
        <FeatureLab
          key={revision}
          language={language}
          onLanguage={setLanguage}
        />
      ) : (
        <div className="example-grid" key={revision}>
          <Standalone language={language} />
          <Controlled language={language} />
        </div>
      )}
    </div>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<Examples />);
