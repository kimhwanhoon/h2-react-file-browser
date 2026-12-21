import { useState } from "react";
import {
  FileBrowser,
  type ExperimentalFileBrowserPlugin,
  type FileBrowserIconProps,
  type FileBrowserSlotProps,
} from "h2-react-file-browser";
import { useHeadlessFileBrowser } from "h2-react-file-browser/headless";
import type { Language } from "./examplePanels";
import { initial } from "./sample";

function SearchMark(props: FileBrowserIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      {...props}
    >
      <circle cx="10.5" cy="10.5" r="5.75" />
      <path d="m15 15 4.5 4.5M10.5 8v5M8 10.5h5" strokeLinecap="round" />
    </svg>
  );
}

function Toolbar({ defaultContent }: FileBrowserSlotProps) {
  return <div className="developer-toolbar">{defaultContent}</div>;
}

function CustomBrowser({ language }: { language: Language }) {
  const ko = language === "ko";
  const { state, actions } = useHeadlessFileBrowser({
    files: initial,
    locale: language,
    readOnly: true,
  });
  return (
    <div className="developer-custom">
      <div className="developer-custom-title">
        <h3>{state.title}</h3>
        <button
          type="button"
          disabled={!state.canGoBack}
          onClick={actions.goBack}
        >
          {ko ? "뒤로" : "Back"}
        </button>
      </div>
      <input
        aria-label={ko ? "사용자 검색" : "Custom search"}
        placeholder={ko ? "파일 검색" : "Search files"}
        value={state.searchQuery}
        onChange={(e) => actions.search(e.target.value)}
      />
      {state.previewed ? (
        <div className="developer-preview">
          {state.previewed.image && state.previewed.url && (
            <img src={state.previewed.url} alt="" />
          )}
          <strong>
            <bdi>{state.previewed.name}</bdi>
          </strong>
          <button type="button" onClick={actions.closePreview}>
            {ko ? "미리보기 닫기" : "Close preview"}
          </button>
        </div>
      ) : (
        <ul>
          {state.entries.map((item) => (
            <li key={item.id}>
              <input
                type="checkbox"
                checked={state.selectedIds.includes(item.id)}
                aria-label={(ko ? "선택 " : "Select ") + item.name}
                onChange={() => actions.toggleSelection(item.id)}
              />
              <button type="button" onClick={() => actions.open(item.id)}>
                <bdi>{item.name}</bdi>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function DeveloperLab({ language }: { language: Language }) {
  const ko = language === "ko";
  const [picked, show] = useState("");
  const plugin: ExperimentalFileBrowserPlugin = {
    id: "demo",
    toolbar: ({ entries }) =>
      entries.length
        ? [
            {
              id: "inspect",
              label: ko ? "선택 보기" : "Show selection",
              onSelect: ({ entries }) =>
                show(entries.map((item) => item.name).join(", ")),
            },
          ]
        : [],
  };
  return (
    <section className="integration-panel developer-panel">
      <div className="example-title">
        <h2>{ko ? "개발자 API" : "Developer API"}</h2>
      </div>
      <div className="developer-grid">
        <section>
          <h3>{ko ? "헤드리스 컨트롤러" : "Headless controller"}</h3>
          <CustomBrowser language={language} />
        </section>
        <section>
          <h3>{ko ? "확장한 컴포넌트" : "Extended component"}</h3>
          <FileBrowser
            initialFiles={initial}
            locale={language}
            height={510}
            className="developer-studio"
            sidebar={false}
            theme="soft"
            branding={{ name: ko ? "스튜디오 파일" : "Studio files" }}
            icons={{ search: SearchMark }}
            slots={{ toolbar: Toolbar }}
            selectedIds={["photo0"]}
            experimentalPlugins={[plugin]}
          />
          {picked && (
            <p role="status" className="developer-feedback">
              <bdi>{picked}</bdi>
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
