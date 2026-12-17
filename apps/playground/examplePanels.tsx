import { useState } from "react";

import {
  FileManager,
  type Entry,
  type FileAction,
  type ManagerStatus,
} from "@folio/react";

import { initial } from "./sample";
import { exampleActions } from "./exampleActions";

const seed = initial.filter(
  (item) => !["folder0", "folder1", "note0", "note1"].includes(item.id),
);
export const copy = {
  en: {
    title: "React examples",
    standalone: "Standalone",
    controlled: "Controlled",
    first: "Folio keeps the file list and undo history.",
    second: "Your app decides which changes to apply.",
    reset: "Reset both",
    accept: "Apply edits",
    state: "View state",
    ready: "Ready",
    loading: "Loading",
    error: "Error",
    inspect: "Selected IDs",
    accepted: "Applied",
    declined: "Declined",
    hint: "Select a file, then choose Inspect selection.",
    local: "Rename a file here and undo the change.",
  },
  ko: {
    title: "React 예제",
    standalone: "독립형",
    controlled: "제어형",
    first: "Folio가 목록과 실행 취소 기록을 관리합니다.",
    second: "앱에서 반영할 변경 사항을 결정합니다.",
    reset: "모두 초기화",
    accept: "변경 반영",
    state: "화면 상태",
    ready: "준비",
    loading: "로딩",
    error: "오류",
    inspect: "선택한 ID",
    accepted: "반영",
    declined: "거절",
    hint: "파일을 선택한 후 선택 항목 확인을 누르세요.",
    local: "파일 이름을 변경한 뒤 실행 취소를 눌러 보세요.",
  },
};
export type Language = keyof typeof copy;

export function Standalone({ language }: { language: Language }) {
  const text = copy[language];
  return (
    <section className="example-panel">
      <div className="example-title">
        <h2>{text.standalone}</h2>
        <code>initialFiles</code>
      </div>
      <p className="explanation">{text.first}</p>
      <div className="host-bar">{text.local}</div>
      <FileManager initialFiles={seed} locale={language} />
    </section>
  );
}

export function Controlled({ language }: { language: Language }) {
  const [files, setFiles] = useState<readonly Entry[]>(seed);
  const [accept, setAccept] = useState(true);
  const [status, setStatus] = useState<ManagerStatus>("ready");
  const [last, setLast] = useState<{
    label: "accepted" | "declined" | "inspect";
    ids: readonly string[];
    type?: FileAction["type"];
  }>();
  const text = copy[language];
  function handleAction(action: FileAction) {
    setLast({
      label: accept ? "accepted" : "declined",
      ids: action.ids,
      type: action.type,
    });
    if (accept) setFiles(action.nextFiles);
  }
  return (
    <section className="example-panel">
      <div className="example-title">
        <h2>{text.controlled}</h2>
        <code>files + onFileAction</code>
      </div>
      <p className="explanation">{text.second}</p>
      <div className="host-bar">
        <label>
          <input
            type="checkbox"
            checked={accept}
            onChange={(e) => setAccept(e.target.checked)}
          />
          {text.accept}
        </label>
        <select
          aria-label={text.state}
          value={status}
          onChange={(e) => setStatus(e.target.value as ManagerStatus)}
        >
          {(["ready", "loading", "error"] as const).map((s) => (
            <option key={s} value={s}>
              {text[s]}
            </option>
          ))}
        </select>
      </div>
      <FileManager
        files={files}
        onFileAction={handleAction}
        defaultView="list"
        locale={language}
        status={status}
        onRetry={() => setStatus("ready")}
        {...exampleActions((ids) => setLast({ label: "inspect", ids }))}
      />
      <output className="event-log">
        {last
          ? [text[last.label], last.type, last.ids.join(", ")]
              .filter(Boolean)
              .join(" · ")
          : text.hint}
      </output>
    </section>
  );
}
