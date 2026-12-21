import type { Entry, Layout } from "h2-react-file-browser";

export interface PlaygroundOptions {
  view: Layout;
  height: number;
  locale: "en" | "ko" | "ar";
  direction: "ltr" | "rtl";
  compact: boolean;
  sidebar: boolean;
  readOnly: boolean;
  fullscreen: boolean;
}

export const playgroundFiles: Entry[] = [
  { id: "design", parent: "root", name: "Design", folder: true, date: 1 },
  { id: "research", parent: "root", name: "Research", folder: true, date: 2 },
  {
    id: "brief",
    parent: "root",
    name: "Project brief.txt",
    mime: "text/plain",
    body: "Review the first draft before sharing.",
    size: 37,
    date: 3,
  },
  {
    id: "notes",
    parent: "design",
    name: "Design notes.txt",
    mime: "text/plain",
    body: "Use a quiet palette and keep controls reachable.",
    size: 48,
    date: 4,
  },
  {
    id: "summary",
    parent: "research",
    name: "Summary.txt",
    mime: "text/plain",
    body: "Keep navigation in the host when it owns routing.",
    size: 48,
    date: 5,
  },
];
const embedded: PlaygroundOptions = {
  view: "list",
  height: 360,
  locale: "en",
  direction: "ltr",
  compact: true,
  sidebar: true,
  readOnly: false,
  fullscreen: true,
};
export const playgroundPresets = {
  Embedded: embedded,
  "Read-only": {
    ...embedded,
    height: 420,
    compact: false,
    sidebar: false,
    readOnly: true,
  },
  RTL: {
    ...embedded,
    view: "grid",
    locale: "ar",
    direction: "rtl",
    height: 460,
    compact: false,
  },
} satisfies Record<string, PlaygroundOptions>;

export function playgroundCode(options: PlaygroundOptions) {
  const lines = [
    `      defaultView=${JSON.stringify(options.view)}`,
    `      height={${options.height}}`,
    `      locale=${JSON.stringify(options.locale)}`,
    `      direction=${JSON.stringify(options.direction)}`,
    options.locale === "ar" ? "      translations={{ ar }}" : "",
    options.compact ? "      compact" : "",
    !options.sidebar ? "      sidebar={false}" : "",
    options.readOnly ? "      readOnly" : "",
    options.fullscreen ? "      allowFullscreen" : "",
  ].filter(Boolean);
  return [
    'import { FileBrowser, type Entry } from "h2-react-file-browser";',
    ...(options.locale === "ar"
      ? ['import ar from "h2-react-file-browser/locales/ar";']
      : []),
    'import "h2-react-file-browser/style.css";',
    "",
    "const files: Entry[] = [",
    ...playgroundFiles.map((file) => "  " + JSON.stringify(file) + ","),
    "];",
    "",
    "export default function App() {",
    "  return (",
    "    <FileBrowser",
    "      initialFiles={files}",
    ...lines,
    "    />",
    "  );",
    "}",
  ].join("\n");
}
