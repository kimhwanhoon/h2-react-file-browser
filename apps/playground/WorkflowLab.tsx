import { useMemo, useRef, useState } from "react";
import {
  FileBrowser,
  type FileConflict,
  type Preferences,
} from "h2-react-file-browser";
import { initial } from "./sample";
import type { Language } from "./examplePanels";

function preferences(): Preferences | undefined {
  try {
    return { key: "h2fb:workflows", storage: window.localStorage };
  } catch {
    return undefined;
  }
}
export function WorkflowLab({ language }: { language: Language }) {
  const ko = language === "ko";
  const [large, setLarge] = useState(false);
  const [files, setFiles] =
    useState<readonly (typeof initial)[number][]>(initial);
  const [selected, setSelected] = useState(["photo0", "note0"]);
  const [status, report] = useState("");
  const [storage] = useState(preferences);
  const nextId = useRef(0);
  const [conflicts, setConflicts] = useState<readonly FileConflict[]>([
    {
      id: "sample",
      name: "Brand guide.md",
      choices: [
        { id: "keep", label: ko ? "둘 다 유지" : "Keep both" },
        { id: "skip", label: ko ? "건너뛰기" : "Skip" },
      ],
    },
  ]);
  const folders = useMemo(
    () =>
      large
        ? Array.from({ length: 10_000 }, (_, i) => ({
            id: "folder-" + i,
            parent: "root",
            name: "Folder " + String(i + 1).padStart(5, "0"),
            folder: true,
            date: 10_000 - i,
          }))
        : [],
    [large],
  );
  return (
    <section className="integration-panel workflow-panel">
      <div className="example-title">
        <h2>{ko ? "파일 작업" : "File workflows"}</h2>
        <div className="example-actions">
          <button
            type="button"
            aria-pressed={!large}
            onClick={() => setLarge(false)}
          >
            {ko ? "작업 공간" : "Workspace"}
          </button>
          <button
            type="button"
            aria-pressed={large}
            onClick={() => setLarge(true)}
          >
            {ko ? "폴더 10,000개" : "10,000 folders"}
          </button>
        </div>
      </div>
      {!large && (
        <p className="explanation">
          {ko
            ? "선택 목록에서 다른 폴더의 항목을 함께 확인하세요. 도구 모음에서 저장과 충돌 해결을 시험해 보세요."
            : "Review files from different folders in the selection basket. Try Save as and Review file conflicts from the toolbar."}
        </p>
      )}
      {large ? (
        <FileBrowser
          key="scale"
          files={folders}
          viewPreset="columns"
          height={660}
          locale={language}
          readOnly
        />
      ) : (
        <>
          <FileBrowser
            key="workspace"
            files={files}
            onFilesChange={setFiles}
            onFileAction={(action) => {
              if (action.type === "import")
                report(
                  action.uploads
                    ?.map((upload) => upload.relativePath)
                    .join(", ") ?? "",
                );
            }}
            selectedIds={selected}
            onSelectionChange={setSelected}
            selectionScope="dataset"
            selectionBasket
            saveAs={{
              defaultName: "Notes.md",
              allowOverwrite: true,
              onSave({ folderId, name, replaceId }) {
                const entry = {
                  id: replaceId ?? "local-save-" + nextId.current++,
                  parent: folderId,
                  name,
                  date: Date.now(),
                  mime: "text/plain",
                  body: "Local example",
                };
                setFiles((current) => [
                  ...current.filter((file) => file.id !== replaceId),
                  entry,
                ]);
                report(name);
              },
            }}
            copyDetails
            filters
            savedSearches
            preferences={storage}
            conflicts={{
              items: conflicts,
              onResolve(decisions) {
                report(decisions.map((d) => d.choice).join(", "));
                setConflicts([]);
              },
            }}
            uploadOptions={{
              allowFolders: true,
              preserveStructure: true,
              maxFiles: 50,
            }}
            locale={language}
            height={660}
          />
          {status && (
            <p className="explanation" role="status">
              {status}
            </p>
          )}
        </>
      )}
    </section>
  );
}
