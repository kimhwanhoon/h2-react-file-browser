import { useState } from "react";
import { viewPresets, type ViewPreset } from "h2-react-file-browser";
import { MotionFileBrowser } from "h2-react-file-browser/motion";
import type { Language } from "./examplePanels";
import { initial } from "./sample";

const names = {
  en: { gallery: "Gallery", workspace: "Workspace", columns: "Columns" },
  ko: { gallery: "갤러리", workspace: "작업 공간", columns: "열 보기" },
};

export function ExperienceLab({ language }: { language: Language }) {
  const ko = language === "ko";
  const [motion, setMotion] = useState(true);
  const [loading, setLoading] = useState(false);
  const [preset, setPreset] = useState<ViewPreset>("gallery");
  const [selected, setSelected] = useState<string[]>(["photo0"]);
  return (
    <section className="integration-panel experience-panel">
      <div className="example-title">
        <h2>{ko ? "파일 탐색과 모션" : "Browsing and motion"}</h2>
        <div className="example-actions">
          <button
            type="button"
            aria-pressed={motion}
            onClick={() => setMotion(!motion)}
          >
            {ko ? "모션" : "Motion"}
          </button>
          <button
            type="button"
            aria-pressed={loading}
            onClick={() => setLoading(!loading)}
          >
            {ko ? "로딩 표시" : "Show loading"}
          </button>
          <label>
            {ko ? "보기 프리셋" : "View preset"}
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as ViewPreset)}
            >
              {(Object.keys(viewPresets) as ViewPreset[]).map((id) => (
                <option key={id} value={id}>
                  {names[language][id]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="explanation">
        {ko
          ? "사진을 열고 목록으로 돌아오세요. 모션을 끄고 같은 동작을 비교하거나, 보기 프리셋과 로딩 화면을 바꿔 보세요."
          : "Open a photo and return to the grid. Turn Motion off to compare, or try a view preset and its loading state."}
      </p>
      <MotionFileBrowser
        key={preset}
        initialFiles={initial}
        selectedIds={selected}
        onSelectionChange={setSelected}
        locale={language}
        viewPreset={preset}
        motion={motion}
        status={loading ? "loading" : "ready"}
        height={640}
        allowFullscreen
        theme="soft"
        detailsPanel={{ defaultOpen: true }}
        skeleton
        hoverPreview
        gestures
      />
    </section>
  );
}
