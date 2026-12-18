import { useState } from "react";

import {
  FileBrowser,
  type Entry,
  type FileAction,
  type FileProgress,
  type ManagerStatus,
} from "h2-react-file-browser";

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
    first: "H2 keeps the file list and undo history.",
    second: "Your app decides which changes to apply.",
    reset: "Reset both",
    accept: "Apply edits",
    state: "View state",
    batch: "Simulate progress",
    retry: "Retry",
    cancel: "Cancel",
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
    first: "H2가 목록과 실행 취소 기록을 관리합니다.",
    second: "앱에서 반영할 변경 사항을 결정합니다.",
    reset: "모두 초기화",
    accept: "변경 반영",
    state: "화면 상태",
    batch: "진행률 예제",
    retry: "재시도",
    cancel: "취소",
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
      <FileBrowser initialFiles={seed} locale={language} />
    </section>
  );
}

export function Controlled({ language }: { language: Language }) {
  const [files, setFiles] = useState<readonly Entry[]>(seed);
  const [progress, setProgress] = useState<FileProgress[]>([]);
  const [accept, setAccept] = useState(true);
  const [status, setStatus] = useState<ManagerStatus>("ready");
  const [last, setLast] = useState<{
    label: "accepted" | "declined" | "inspect" | "retry" | "cancel";
    ids: readonly string[];
    type?: FileAction["type"];
  }>();
  const text = copy[language];
  function handleProgress(ids: readonly string[], label: "retry" | "cancel") {
    setProgress((old) =>
      old.map((x) =>
        ids.includes(x.id)
          ? { id: x.id, status: label === "retry" ? "complete" : "cancelled" }
          : x,
      ),
    );
    setLast({ label, ids });
  }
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
        <label>
          <input
            type="checkbox"
            checked={!!progress.length}
            onChange={(e) =>
              setProgress(
                e.target.checked
                  ? files
                      .filter((x) => !x.folder && !x.deleted)
                      .slice(0, 10)
                      .map(({ id }, i) =>
                        i < 2
                          ? { id, status: "failed" }
                          : i === 2
                            ? { id, status: "active", percent: 56 }
                            : { id, status: "complete" },
                      )
                  : [],
              )
            }
          />
          {text.batch}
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
      <FileBrowser
        files={files}
        onFileAction={handleAction}
        defaultView="list"
        locale={language}
        status={status}
        fileProgress={progress}
        onRetryFiles={(ids) => handleProgress(ids, "retry")}
        onCancelFiles={(ids) => handleProgress(ids, "cancel")}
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
