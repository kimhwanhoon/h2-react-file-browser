import { useState } from "react";
import {
  FileBrowser,
  type FileFeatures,
  type HeaderOptions,
} from "h2-react-file-browser";
import { initial } from "./sample";
import type { Language } from "./examplePanels";
const labels = {
  en: {
    settings: "Workspace settings",
    showStorage: "Show storage usage",
    sidebar: "Sidebar",
    workspace: "Workspace",
    hidden: "Hidden",
    collections: "Collections",
    features: "File features",
    brand: "Branding",
    standard: "Default",
    studioBrand: "Studio Drive",
    custom: "Custom element",
    none: "No brand",
    controls: "Header controls",
    visible: "Show header",
    search: "Search",
    language: "Language",
    appearance: "Appearance",
    organize: "Organize",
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
    settings: "작업 공간 설정",
    showStorage: "저장 공간 사용량 표시",
    sidebar: "사이드바",
    workspace: "작업 공간",
    hidden: "숨김",
    collections: "컬렉션 메뉴",
    features: "파일 기능",
    brand: "브랜딩",
    standard: "기본",
    studioBrand: "Studio Drive",
    custom: "사용자 컴포넌트",
    none: "브랜드 숨기기",
    controls: "헤더 설정",
    visible: "헤더 표시",
    search: "검색",
    language: "언어",
    appearance: "화면 설정",
    organize: "정리하기",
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
const headerKeys = ["search", "language", "appearance", "organize"] as const;
function StudioMark() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="12" fill="#114739" />
      <path d="M8 28 18 10l10 18Z" fill="#aff7bc" />
      <path d="m18 28 8-14 8 14Z" fill="#36c8a8" />
      <circle cx="27" cy="10" r="3" fill="#fadb76" />
    </svg>
  );
}

function StudioBrand() {
  return (
    <span className="studio-brand">
      <StudioMark />
      Studio Drive
    </span>
  );
}

export function FeatureLab({
  language,
  onLanguage,
}: {
  language: Language;
  onLanguage?: (language: Language) => void;
}) {
  const [storage, setStorage] = useState(true);
  const [active, setActive] = useState<string>();
  const [side, setSide] = useState("standard");
  const [brand, setBrand] = useState("standard");
  const [header, setHeader] = useState<HeaderOptions>({});
  const [visible, setVisible] = useState(true);
  const hidden = headerKeys.filter((key) => header[key] === false);
  const branding =
    brand === "studioBrand" ? (
      { logo: <StudioMark />, name: "Studio Drive" }
    ) : brand === "custom" ? (
      <StudioBrand />
    ) : brand === "none" ? (
      false
    ) : undefined;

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
          <select
            value={data}
            onChange={(e) => {
              setActive(undefined);
              setData(e.target.value);
            }}
          >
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
        <label>
          {text.brand}
          <select value={brand} onChange={(e) => setBrand(e.target.value)}>
            {(["standard", "studioBrand", "custom", "none"] as const).map(
              (key) => (
                <option key={key} value={key}>
                  {text[key]}
                </option>
              ),
            )}
          </select>
        </label>
        <label>
          {text.sidebar}
          <select value={side} onChange={(e) => setSide(e.target.value)}>
            {(["standard", "workspace", "hidden"] as const).map((key) => (
              <option key={key} value={key}>
                {text[key]}
              </option>
            ))}
          </select>
        </label>
        <details className="lab-header">
          <summary>{text.controls}</summary>
          <label>
            {text.visible}
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
            />
          </label>
          {headerKeys.map((key) => (
            <label key={key}>
              {text[key]}
              <input
                type="checkbox"
                disabled={!visible || (key === "language" && !onLanguage)}
                checked={header[key] ?? true}
                onChange={(e) =>
                  setHeader({ ...header, [key]: e.target.checked })
                }
              />
            </label>
          ))}
        </details>
        <p>{text.hint}</p>
        <pre dir="ltr">
          {[
            "<FileBrowser",
            side === "workspace"
              ? "  sidebar={workspaceSidebar} settings={workspaceSettings}"
              : side === "hidden"
                ? "  sidebar={false}"
                : "",
            visible ? "  allowFullscreen" : "",
            brand === "studioBrand"
              ? '  branding={{ logo: <StudioMark />, name: "Studio Drive" }}'
              : brand === "custom"
                ? "  branding={<StudioBrand />}"
                : brand === "none"
                  ? "  branding={false}"
                  : "",
            !visible
              ? "  header={false}"
              : hidden.length
                ? "  header={{ " +
                  hidden.map((key) => key + ": false").join(", ") +
                  " }}"
                : "",
            onLanguage ? "  onLocaleChange={changeLanguage}" : "",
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
        sidebar={
          side === "hidden"
            ? false
            : side === "workspace"
              ? {
                  collapsible: true,
                  collapsibleSections: true,
                  activeId: active,
                  onNavigate: () => setActive(undefined),
                  sections: [
                    {
                      id: "sets",
                      label: text.collections,
                      items: [
                        {
                          id: "studio",
                          label: text.studio,
                          icon: <span aria-hidden>◈</span>,
                          onClick: (id) => {
                            setData(id);
                            setActive(id);
                          },
                        },
                        {
                          id: "photos",
                          label: text.photos,
                          icon: <span aria-hidden>▧</span>,
                          badge: photos.length,
                          onClick: (id) => {
                            setData(id);
                            setActive(id);
                          },
                        },
                      ],
                    },
                    "navigation",
                    "folders",
                    "tags",
                  ],
                  storage: storage
                    ? { used: 18 * 1024 ** 2, total: 50 * 1024 ** 2 }
                    : undefined,
                }
              : undefined
        }
        settings={
          side === "workspace"
            ? {
                items: [
                  "theme",
                  "reduceMotion",
                  "view",
                  "thumbnailSize",
                  "language",
                  {
                    id: "workspace",
                    label: text.settings,
                    render: () => (
                      <label>
                        <input
                          type="checkbox"
                          checked={storage}
                          onChange={(event) => setStorage(event.target.checked)}
                        />
                        {text.showStorage}
                      </label>
                    ),
                  },
                  "shortcuts",
                ],
              }
            : undefined
        }
        allowFullscreen={visible}
        branding={branding}
        header={visible ? header : false}
        onLocaleChange={
          onLanguage
            ? (code) => onLanguage(code === "ko" ? "ko" : "en")
            : undefined
        }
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
