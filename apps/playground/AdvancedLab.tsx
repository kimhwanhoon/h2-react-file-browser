import { useState } from "react";
import {
  FileBrowser,
  createDropChannel,
  type FileBrowserProps,
  type Entry,
  type ShareMember,
  type PageRequest,
} from "h2-react-file-browser";
import { visibleEntries } from "h2-react-file-browser/core";
import { initial } from "./sample";
import type { Language } from "./examplePanels";

const photos = initial.filter((x) => x.image);
const archive: Entry = {
  id: "archive",
  parent: "root",
  name: "Studio archive",
  date: 1,
  folder: true,
};
const collection = Array.from({ length: 54 }, (_, i) => ({
  ...photos[i % photos.length],
  name: String(i + 1).padStart(2, "0") + " · " + photos[i % photos.length].name,
  id: String(i),
}));
function Pages({ locale, infinite }: { locale: Language; infinite: boolean }) {
  const [request, set] = useState<PageRequest>({
    reason: "reset",
    page: 1,
    folderId: "root",
    filters: {},
    query: "",
    sort: "newest",
  });
  const ordered = visibleEntries(collection, {
    place: request.folderId,
    language: locale,
    query: request.query,
    sort: request.sort,
  });
  const limit = request.page * 9;
  return (
    <FileBrowser
      readOnly
      locale={locale}
      sidebar={false}
      files={ordered.slice(infinite ? 0 : limit - 9, limit)}
      pagination={{
        mode: infinite ? "infinite" : "pages",
        page: request.page,
        hasMore: ordered.length > limit,
        nextCursor: String(limit),
        onRequest: set,
      }}
    />
  );
}

function TransfersDemo({ locale }: { locale: Language }) {
  const [channel] = useState(createDropChannel);
  const [chosen, set] = useState<string[]>([]);
  const ko = locale === "ko";
  return (
    <div className="advanced-grid">
      <FileBrowser
        compact
        height={550}
        locale={locale}
        files={photos}
        transfers={{ channel, panelId: "photos" }}
      />
      <FileBrowser
        compact
        height={550}
        locale={locale}
        files={photos.filter((x) => chosen.includes(x.id))}
        transfers={{
          channel,
          panelId: "album",
          targets: [
            {
              id: "add",
              label: ko ? "앨범에 추가" : "Add to album",
              canDrop: (t) =>
                t.sourcePanel === "photos" &&
                t.ids.some((id) => !chosen.includes(id)),
              onDrop: (t) => set((prev) => [...new Set([...prev, ...t.ids])]),
            },
            {
              id: "locked",
              label: ko ? "잠긴 폴더" : "Locked folder",
              canDrop: () => false,
              onDrop: () => {},
            },
          ],
        }}
      />
    </div>
  );
}

function Actions({ locale }: { locale: Language }) {
  const ko = locale === "ko";
  const [files, setFiles] = useState<readonly Entry[]>([archive, ...photos]);
  const [message, report] = useState("");
  const [access, setAccess] = useState<
    Record<string, { members: readonly ShareMember[]; link: string }>
  >({});
  const roles = [
    { id: "viewer", label: ko ? "뷰어" : "Viewer" },
    { id: "editor", label: ko ? "편집자" : "Editor" },
  ];
  const sharing: FileBrowserProps["sharing"] = (file) => {
    const { members, link } = access[file.id] ?? {
      members: [
        { id: "a", name: "Mina Park", role: "editor", locked: true },
        { id: "b", name: "Alex Chen", role: "viewer" },
      ],
      link: "private",
    };
    return {
      members,
      roles,
      link: {
        access: link,
        options: [
          { id: "private", label: ko ? "제한됨" : "Restricted" },
          { id: "team", label: ko ? "팀" : "Team" },
        ],
      },
      onChange: (change) => {
        let rows = members;
        if (change.type === "invite") {
          if (members.some((m) => m.id === change.email))
            return ko ? "이미 추가한 주소입니다." : "Already added.";
          rows = [
            ...members,
            { id: change.email, name: change.email, role: change.role },
          ];
        } else if (change.type === "remove")
          rows = members.filter((m) => m.id !== change.memberId);
        else if (change.type === "role")
          rows = members.map((m) =>
            m.id === change.memberId ? { ...m, role: change.role } : m,
          );
        setAccess({
          ...access,
          [file.id]: {
            members: rows,
            link: change.type === "link" ? change.access : link,
          },
        });
        report(
          ko
            ? "이 탭에서만 반영한 예시입니다."
            : "Updated the local demo only.",
        );
      },
    };
  };
  return (
    <>
      <FileBrowser
        files={files}
        onFilesChange={setFiles}
        locale={locale}
        bulkRename
        theme="corporate"
        sharing={sharing}
        lazyFolders={{
          canLoad: (item) => item.id === archive.id,
          load: async (folder) => {
            await new Promise((resolve) => setTimeout(resolve, 450));
            return photos.slice(0, 3).map((item) => ({
              ...item,
              id: "old-" + item.id,
              parent: folder.id,
            }));
          },
          onLoaded: (_, rows) =>
            setFiles((prev) => [
              ...prev.filter((x) => !rows.some((row) => row.id === x.id)),
              ...rows,
            ]),
        }}
        versionHistory={(file) =>
          file.image
            ? {
                versions: ["v3", "v2", "v1"].map((id, i) => ({
                  id,
                  current: i === 0,
                  author: i === 1 ? "Alex Chen" : "Mina Park",
                  date: file.date - 86400000 * i,
                  size: Math.round((file.size ?? 0) * (1 - i * 0.09)),
                  metadata:
                    i === 1
                      ? ko
                        ? "색상 보정"
                        : "Color correction"
                      : undefined,
                })),
                onPreview: (v) =>
                  report(
                    (ko ? "미리보기 요청" : "Preview requested") +
                      " · " +
                      file.name +
                      " · " +
                      v.id,
                  ),
                onRestore: (v) =>
                  report(
                    (ko ? "복원 요청" : "Restore requested") +
                      " · " +
                      file.name +
                      " · " +
                      v.id,
                  ),
                onDownload: (v) =>
                  report(
                    (ko ? "다운로드 요청" : "Download requested") +
                      " · " +
                      file.name +
                      " · " +
                      v.id,
                  ),
              }
            : undefined
        }
      />
      <output className="event-log">
        {message ||
          (ko
            ? "로컬 데모 · 실제로 초대나 복원 요청을 보내지 않습니다."
            : "Local demo · Version actions are logged here. Invitations stay in this tab.")}
      </output>
    </>
  );
}

export function AdvancedLab({ language }: { language: Language }) {
  const ko = language === "ko";
  const [tab, set] = useState(0);
  const names = ko
    ? ["파일 작업", "페이지", "무한 스크롤", "패널 간 이동"]
    : ["File actions", "Pages", "Infinite scroll", "Transfers"];
  const hints = ko
    ? [
        "사진을 우클릭해 버전 기록과 공유를 확인하세요. 여러 항목을 선택하면 이름을 한 번에 바꿀 수 있습니다. Studio archive 폴더는 열 때 불러옵니다.",
        "아래에서 페이지를 넘기거나 검색해 보세요.",
        "아래로 스크롤하면 사진을 9개씩 더 불러옵니다.",
        "첫 패널에서 사진을 드래그하거나 선택 후 보내기 버튼을 누르세요.",
      ]
    : [
        "Right-click a photo for version history or access. Select several to rename them together. Open Studio archive to load its contents.",
        "Use the page controls below the photos. Search or sort to start again at page one.",
        "Scroll down to append nine photos at a time.",
        "Drag photos from the first panel or select them and choose Send to. The album is local to this example.",
      ];
  return (
    <section className="integration-panel advanced-example">
      <div className="example-title">
        <h2>{ko ? "고급 파일 관리" : "Advanced file management"}</h2>
        <div className="example-actions">
          {names.map((name, i) => (
            <button key={i} aria-pressed={i === tab} onClick={() => set(i)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className="explanation">{hints[tab]}</p>
      {tab === 0 ? (
        <Actions locale={language} />
      ) : tab === 3 ? (
        <TransfersDemo locale={language} />
      ) : (
        <Pages key={tab} locale={language} infinite={tab === 2} />
      )}
    </section>
  );
}
