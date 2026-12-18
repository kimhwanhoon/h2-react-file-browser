import { useState } from "react";
import {
  FileBrowser,
  themePresets,
  type ThemePreset,
  type ThemeChoice,
  type Preferences,
} from "h2-react-file-browser";
import type { Language } from "./examplePanels";
import { initial } from "./sample";

function panelPreferences(): Preferences | undefined {
  try {
    return { key: "h2fb:personalize", storage: window.localStorage };
  } catch {
    return undefined;
  }
}
export function PersonalizationLab({
  language,
  onLanguage,
}: {
  language: Language;
  onLanguage: (value: Language) => void;
}) {
  const ko = language === "ko";
  const [choice, setChoice] = useState<ThemeChoice>({});
  const preset = choice.preset ?? "soft";
  const [rtl, setRTL] = useState(false);
  const [preferences] = useState(panelPreferences);
  const names: Record<ThemePreset, string> = ko
    ? {
        default: "기본",
        minimal: "미니멀",
        corporate: "기업용",
        soft: "소프트",
        monochrome: "모노크롬",
      }
    : {
        default: "Default",
        minimal: "Minimal",
        corporate: "Corporate",
        soft: "Soft",
        monochrome: "Monochrome",
      };
  return (
    <section className="integration-panel personalize-panel">
      <div className="example-title">
        <h2>{ko ? "테마와 레이아웃" : "Theme and layout"}</h2>
        <div className="example-actions">
          {(Object.keys(themePresets) as ThemePreset[]).map((name) => (
            <button
              key={name}
              onClick={() => setChoice({ preset: name })}
              aria-pressed={preset === name}
            >
              <span
                className="swatch"
                style={{
                  background: themePresets[name].primaryColor ?? "#244fc5",
                }}
              />
              {names[name]}
            </button>
          ))}
          <button aria-pressed={rtl} onClick={() => setRTL(!rtl)}>
            {ko ? "오른쪽에서 왼쪽" : "Right to left"}
          </button>
        </div>
      </div>
      <p className="explanation">
        {ko
          ? "필터로 사진을 찾거나 항목을 우클릭하세요. F2로 단축키를 확인하고 설정에서 이 패널의 환경설정을 초기화할 수 있습니다."
          : "Filter photos or right-click an item. Press F2 for shortcuts. Use Settings to reset this panel’s saved preferences."}
      </p>
      <FileBrowser
        initialFiles={initial}
        theme="soft"
        locale={language}
        onLocaleChange={(code) => onLanguage(code === "ko" ? "ko" : "en")}
        direction={rtl ? "rtl" : "ltr"}
        settings={{ themeEditor: { value: choice, onChange: setChoice } }}
        preferences={preferences}
        shortcuts={{ help: "F2" }}
        filters
        customFilters={[
          {
            id: "star",
            label: ko ? "별표 표시만" : "Starred only",
            predicate: (file) => !!file.star,
          },
        ]}
        itemMenu={{
          placement: "pointer",
          groups: [
            {
              label: ko ? "보기" : "View",
              items: ["open", "quick", "preview", "download"],
            },
            {
              label: ko ? "정리" : "Organize",
              items: ["favorite", "tag", "rename", "move", "restore"],
            },
            {
              label: ko ? "편집" : "Edit",
              items: ["copy", "cut", "paste", "trash"],
            },
          ],
        }}
      />
    </section>
  );
}
