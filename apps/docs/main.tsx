import { ThemeBuilder } from "./ThemeBuilder";
import { Playground } from "./Playground";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "h2-react-file-browser/style.css";
import "./site.css";
import {
  Api,
  Changelog,
  Examples,
  Install,
  Migration,
  Overview,
} from "./Guides";
import { docs, repo } from "./data";

const pages = [
  ["overview", "Overview", Overview],
  ["install", "Install", Install],
  ["api", "API", Api],
  ["examples", "Examples", Examples],
  ["playground", "Playground", Playground],
  ["theme", "Theme builder", ThemeBuilder],
  ["migration", "Migration", Migration],
  ["changelog", "Changelog", Changelog],
] as const;

const topics = [
  {
    title: "Host-controlled file browser",
    path: "examples/host-controls",
    keywords:
      "read only allowInReadOnly permanent deletion deleteMode appearance dark theme",
    category: "Examples",
  },
  {
    title: "Migrate from v1.9 to v2",
    path: "migration",
    keywords:
      "upgrade rollback React 19 useHeadlessFileBrowser experimentalPlugins FileBrowserPlugin",
    category: "Guide",
  },
  {
    title: "Theme builder",
    path: "theme",
    keywords: "primary color accent palette light dark compact preset branding",
    category: "Appearance",
  },
  {
    title: "Live playground",
    path: "playground",
    keywords: "interactive JSX code compact embedded rtl",
    category: "Examples",
  },
  {
    title: "Install in React 19",
    path: "install",
    keywords: "npm install React next js stylesheet embedded height",
    category: "Guide",
  },
  {
    title: "Application-owned file data",
    path: "install",
    keywords: "controlled host initialFiles storage upload read only",
    category: "Guide",
  },
  {
    title: "Read-only, picker and RTL demos",
    path: "examples",
    keywords: "offline examples rtl right to left preview picker",
    category: "Examples",
  },
  {
    title: "Release history",
    path: "changelog",
    keywords: "changelog releases updates version",
    category: "Releases",
  },
  ...docs.api.map((row) => ({
    title: row.name.replaceAll("`", ""),
    path: "api/" + row.id,
    keywords: row.description,
    category: "Component API",
  })),
];
function readLocation() {
  return window.location.hash.slice(1) || "overview";
}

function App() {
  const [path, setPath] = useState(readLocation);
  const [query, setQuery] = useState("");
  const focus = useRef<HTMLInputElement>(null);
  const content = useRef<HTMLElement>(null);
  const [route, destination] = path.split("/");
  const active = pages.find(([id]) => id === route) ?? pages[0];
  const Page = active[2];
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = !words.length
    ? []
    : topics
        .map((topic) => ({
          ...topic,
          score: words.every((word) =>
            (topic.title + " " + topic.keywords).toLowerCase().includes(word),
          )
            ? 1 +
              words.filter((word) => topic.title.toLowerCase().includes(word))
                .length
            : 0,
        }))
        .filter((hit) => hit.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

  useEffect(() => {
    function update() {
      setPath(readLocation());
      setQuery("");
    }
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        focus.current?.focus();
      } else if (
        event.key === "Escape" &&
        document.activeElement === focus.current
      )
        setQuery("");
    }
    window.addEventListener("hashchange", update);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  useEffect(() => {
    document.title = "H2 React File Browser · " + active[1];
    if (destination) {
      const match = document.getElementById(destination);
      match?.scrollIntoView({ block: "start" });
    } else {
      window.scrollTo(0, 0);
    }
  }, [path, active, destination]);

  return (
    <div className="docs-shell">
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          content.current?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand-link" href="#overview">
            <img src="./logo.svg" width="36" height="36" alt="" />
            <span>H2 React File Browser</span>
          </a>
          <nav aria-label="Documentation">
            {pages.map(([id, label]) => (
              <a
                key={id}
                href={"#" + id}
                aria-current={active[0] === id ? "page" : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="site-search">
            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                if (matches[0]) {
                  window.location.hash = matches[0].path;
                  setQuery("");
                }
              }}
            >
              <input
                ref={focus}
                type="search"
                aria-label="Search documentation"
                placeholder="Search docs"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <kbd aria-hidden="true">⌘ K</kbd>
            </form>
            {!!words.length && (
              <div className="search-results">
                <p role="status">
                  {matches.length
                    ? matches.length + " matches shown"
                    : "No results"}
                </p>
                <ul>
                  {matches.map((hit) => (
                    <li key={hit.path + hit.title}>
                      <a href={"#" + hit.path} onClick={() => setQuery("")}>
                        <strong>{hit.title}</strong>
                        <span>{hit.category}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </header>
      <main id="main" ref={content} tabIndex={-1} className="site-main">
        <Page />
      </main>
      <footer className="site-footer">
        <span>H2 React File Browser · MIT</span>
        <div>
          <a href={repo}>GitHub</a>
          <a href={repo + "/issues"}>Issues</a>
        </div>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
