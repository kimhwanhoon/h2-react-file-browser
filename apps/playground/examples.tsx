import { DeveloperLab } from "./DeveloperLab";
import { WorkflowLab } from "./WorkflowLab";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "h2-react-file-browser/style.css";
import "./examples.css";
import { Standalone, Controlled, copy, type Language } from "./examplePanels";
import { ExperienceLab } from "./ExperienceLab";
import { LanguageLab } from "./LanguageLab";
import { AdvancedLab } from "./AdvancedLab";
import { PersonalizationLab } from "./PersonalizationLab";
import { IntegrationLab } from "./IntegrationLab";
import { FeatureLab } from "./FeatureLab";
function Examples() {
  const [language, setLanguage] = useState<Language>("en");
  const [revision, reset] = useState(0);
  const [lab, setLab] = useState<
    | "compare"
    | "configure"
    | "picker"
    | "list"
    | "personalize"
    | "advanced"
    | "languages"
    | "experience"
    | "workflows"
    | "developer"
  >("compare");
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
          <button
            aria-pressed={lab === "compare"}
            onClick={() => setLab("compare")}
          >
            {language === "en" ? "Compare" : "비교"}
          </button>
          <button
            aria-pressed={lab === "configure"}
            onClick={() => setLab("configure")}
          >
            {language === "en" ? "Configure" : "기능 설정"}
          </button>
          <button
            aria-pressed={lab === "picker"}
            onClick={() => setLab("picker")}
          >
            {language === "en" ? "Picker" : "선택기"}
          </button>
          <button aria-pressed={lab === "list"} onClick={() => setLab("list")}>
            {language === "en" ? "Team files" : "팀 파일"}
          </button>
          <button
            aria-pressed={lab === "personalize"}
            onClick={() => setLab("personalize")}
          >
            {language === "en" ? "Personalize" : "개인 설정"}
          </button>
          <button
            aria-pressed={lab === "advanced"}
            onClick={() => setLab("advanced")}
          >
            {language === "en" ? "Advanced" : "고급 기능"}
          </button>
          <button
            type="button"
            aria-pressed={lab === "experience"}
            onClick={() => setLab("experience")}
          >
            {language === "en" ? "Browsing" : "탐색"}
          </button>
          <button
            type="button"
            aria-pressed={lab === "workflows"}
            onClick={() => setLab("workflows")}
          >
            {language === "en" ? "Workflows" : "파일 작업"}
          </button>
          <button
            type="button"
            aria-pressed={lab === "developer"}
            onClick={() => setLab("developer")}
          >
            {language === "en" ? "Developer" : "개발자"}
          </button>
          <button
            aria-pressed={lab === "languages"}
            onClick={() => setLab("languages")}
          >
            {language === "en" ? "Languages" : "언어"}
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
            {lab !== "compare"
              ? language === "en"
                ? "Reset"
                : "초기화"
              : text.reset}
          </button>
        </div>
      </div>
      {lab === "developer" ? (
        <DeveloperLab key={revision} language={language} />
      ) : lab === "workflows" ? (
        <WorkflowLab key={revision} language={language} />
      ) : lab === "experience" ? (
        <ExperienceLab key={revision} language={language} />
      ) : lab === "languages" ? (
        <LanguageLab key={revision} language={language} />
      ) : lab === "advanced" ? (
        <AdvancedLab key={revision} language={language} />
      ) : lab === "personalize" ? (
        <PersonalizationLab
          key={revision}
          language={language}
          onLanguage={setLanguage}
        />
      ) : lab === "picker" || lab === "list" ? (
        <IntegrationLab
          key={lab + revision}
          picker={lab === "picker"}
          language={language}
        />
      ) : lab === "configure" ? (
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
