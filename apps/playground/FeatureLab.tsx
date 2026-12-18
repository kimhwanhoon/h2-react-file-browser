import { useState } from "react";
import { FileBrowser, type FileFeatures } from "h2-react-file-browser";
import { initial } from "./sample";
import type { Language } from "./examplePanels";
const labels = {
  en: {
    features: "File features",
    compact: "Compact panel",
    favorites: "Favorites",
    tags: "Tags",
    colors: "Colors",
    trash: "Trash and restore",
    access: "Access",
    edit: "Editable",
    read: "Read only",
    off: "Disabled",
    data: "Collection",
    studio: "Studio",
    photos: "Photos",
    hint: "Access settings affect the interface. Your app controls which files it supplies.",
  },
  ko: {
    features: "파일 기능",
    compact: "작은 패널",
    favorites: "즐겨찾기",
    tags: "태그",
    colors: "색상",
    trash: "휴지통과 복원",
    access: "사용 모드",
    edit: "편집 가능",
    read: "읽기 전용",
    off: "비활성화",
    data: "컬렉션",
    studio: "스튜디오",
    photos: "사진",
    hint: "사용 모드는 화면의 동작을 제어합니다. 표시할 파일의 접근 권한은 앱에서 관리하세요.",
  },
};
const photos = initial.filter((x) => x.image);
const switches = ["favorites", "tags", "colors", "trash"] as const;
export function FeatureLab({ language }: { language: Language }) {
  const text = labels[language];
  const [features, configure] = useState<FileFeatures>({});
  const [compact, setCompact] = useState(false);
  const [access, setAccess] = useState("edit");
  const [data, setData] = useState("studio");
  return (
    <section className="feature-lab">
      <div className="lab-controls">
        <h2>{text.features}</h2>
        <div className="lab-switches">
          {switches.map((key) => (
            <button
              key={key}
              type="button"
              role="switch"
              aria-checked={features[key] ?? true}
              onClick={() =>
                configure({ ...features, [key]: !(features[key] ?? true) })
              }
            >
              {text[key]}
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
        <label>
          {text.access}
          <select value={access} onChange={(e) => setAccess(e.target.value)}>
            <option value="edit">{text.edit}</option>
            <option value="read">{text.read}</option>
            <option value="off">{text.off}</option>
          </select>
        </label>
        <label>
          {text.data}
          <select value={data} onChange={(e) => setData(e.target.value)}>
            <option value="studio">{text.studio}</option>
            <option value="photos">{text.photos}</option>
          </select>
        </label>
        <label>
          {text.compact}
          <input
            type="checkbox"
            checked={compact}
            onChange={(e) => setCompact(e.target.checked)}
          />
        </label>
        <p>{text.hint}</p>
        <pre dir="ltr">
          {[
            "<FileBrowser",
            "  allowFullscreen",
            compact ? "  compact height={420}" : "",
            "  initialFiles={" + data + "}",
            '  datasetKey="' + data + '"',
            '  locale="' + language + '"',
            access === "read"
              ? "  readOnly"
              : access === "off"
                ? "  disabled"
                : "",
            "  features={{",
            ...switches.map(
              (k) => "    " + k + ": " + (features[k] ?? true) + ",",
            ),
            "  }}",
            "/>",
          ]
            .filter(Boolean)
            .join("\n")}
        </pre>
      </div>
      <FileBrowser
        allowFullscreen
        compact={compact}
        height={compact ? 420 : undefined}
        initialFiles={data === "studio" ? initial : photos}
        datasetKey={data}
        locale={language}
        readOnly={access === "read"}
        disabled={access === "off"}
        features={features}
      />
    </section>
  );
}
