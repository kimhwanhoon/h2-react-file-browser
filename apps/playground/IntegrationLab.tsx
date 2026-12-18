import { useRef, useState } from "react";
import {
  FileBrowser,
  type FileBrowserHandle,
  type Entry,
} from "h2-react-file-browser";
import type { Language } from "./examplePanels";
import { initial } from "./sample";

const photos = initial
  .filter((x) => x.image)
  .map((file, i) => ({
    ...file,
    metadata: {
      owner: ["Alex Chen", "Mina Park", "Kai Patel", "Sam Lee"][i % 4],
    },
  }));
function owner(item: Entry) {
  const data = item.metadata;
  return data && typeof data === "object" && "owner" in data
    ? String(data.owner)
    : "—";
}

export function IntegrationLab({
  language,
  picker,
}: {
  language: Language;
  picker: boolean;
}) {
  const ko = language === "ko";
  const api = useRef<FileBrowserHandle>(null);
  const [selected, select] = useState<string[]>([]);
  const [result, setResult] = useState("");
  const title = picker
    ? ko
      ? "이미지 선택"
      : "Select images"
    : ko
      ? "팀 라이브러리"
      : "Team library";
  return (
    <section className="example-panel integration-panel">
      <div className="example-title">
        <h2>{title}</h2>
        <div className="example-actions">
          <button onClick={() => api.current?.focusSearch()}>
            {ko ? "검색" : "Search"}
          </button>
          <button
            onClick={() =>
              selected.length
                ? api.current?.clearSelection()
                : api.current?.selectAll()
            }
          >
            {selected.length
              ? ko
                ? "선택 해제"
                : "Clear selection"
              : picker
                ? ko
                  ? "3개 선택"
                  : "Select three"
                : ko
                  ? "모두 선택"
                  : "Select all"}
          </button>
        </div>
      </div>
      <p className="explanation">
        {picker
          ? ko
            ? "이미지를 최대 3개 선택하세요."
            : "Choose up to three images to attach."
          : ko
            ? "담당자 열을 눌러 정렬하세요. 별표가 있는 사진은 삭제하거나 이동할 수 없습니다."
            : "Sort by Owner or resize the columns. Starred images are protected from deletion and moves."}
      </p>
      <FileBrowser
        ref={api}
        initialFiles={photos}
        locale={language}
        height={picker ? 620 : 660}
        branding={false}
        sidebar={false}
        header={{ organize: false, appearance: false }}
        mode={picker ? "picker" : "browser"}
        multiple
        maxSelection={3}
        accept={["image/*"]}
        selectedIds={selected}
        onSelectionChange={(ids) => {
          select(ids);
          setResult("");
        }}
        onConfirm={(items) =>
          setResult(items.map((item) => item.name).join(" · "))
        }
        onCancel={() => setResult(ko ? "선택 취소됨" : "Selection cancelled")}
        defaultView={picker ? "grid" : "list"}
        getPermissions={(item) => ({ delete: !item.star, move: !item.star })}
        uploadOptions={{
          accept: ["image/*"],
          maxFiles: 5,
          maxFileSize: 10 * 1024 ** 2,
        }}
        columns={[
          { key: "name", width: 280, pinned: true },
          {
            key: "owner",
            label: ko ? "담당자" : "Owner",
            width: 170,
            compare: (a, b) => owner(a).localeCompare(owner(b)),
            render: (file) => (
              <span className="example-owner">
                <b>{owner(file).slice(0, 1)}</b>
                {owner(file)}
              </span>
            ),
          },
          {
            key: "access",
            label: ko ? "사용 권한" : "Access",
            width: 140,
            render: (file) => (
              <span className="example-access" data-locked={!!file.star}>
                {file.star
                  ? ko
                    ? "보호됨"
                    : "Protected"
                  : ko
                    ? "편집 가능"
                    : "Editable"}
              </span>
            ),
          },
          { key: "date", width: 150 },
          { key: "size", width: 108 },
        ]}
        renderFileBadge={(item) =>
          !picker && item.star ? (ko ? "보호됨" : "Protected") : null
        }
      />
      <output className="event-log" aria-live="polite">
        {result}
      </output>
    </section>
  );
}
