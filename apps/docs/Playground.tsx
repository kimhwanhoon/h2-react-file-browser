import { useState } from "react";
import { FileBrowser, type Layout } from "h2-react-file-browser";
import ar from "h2-react-file-browser/locales/ar";
import { Code } from "./Code";
import { PageTitle } from "./Guides";
import {
  playgroundCode,
  playgroundFiles,
  playgroundPresets,
  type PlaygroundOptions,
} from "./playgroundData";

const toggles = [
  ["compact", "Compact controls"],
  ["sidebar", "Sidebar"],
  ["readOnly", "Read only"],
  ["fullscreen", "Allow fullscreen"],
] as const;

export function Playground() {
  const [options, update] = useState<PlaygroundOptions>(
    playgroundPresets.Embedded,
  );
  const [preset, setPreset] = useState<keyof typeof playgroundPresets | null>(
    "Embedded",
  );
  const [revision, reset] = useState(0);
  function set<K extends keyof PlaygroundOptions>(
    key: K,
    value: PlaygroundOptions[K],
  ) {
    setPreset(null);
    update((previous) => ({ ...previous, [key]: value }));
  }
  function apply(name: keyof typeof playgroundPresets) {
    setPreset(name);
    update(playgroundPresets[name]);
    reset((n) => n + 1);
  }
  return (
    <>
      <PageTitle eyebrow="Interactive example" title="Live playground">
        Configure a real file browser, test it in place, and copy a runnable
        TypeScript React example.
      </PageTitle>
      <div className="lab-layout">
        <aside className="lab-controls" aria-label="Playground settings">
          <h2>Preview settings</h2>
          <div className="preset-switches">
            {(
              Object.keys(
                playgroundPresets,
              ) as (keyof typeof playgroundPresets)[]
            ).map((name) => (
              <button
                type="button"
                aria-pressed={preset === name}
                key={name}
                onClick={() => apply(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <label>
            View
            <select
              value={options.view}
              onChange={(event) => set("view", event.target.value as Layout)}
            >
              <option value="grid">Grid</option>
              <option value="list">List</option>
              <option value="columns">Columns</option>
            </select>
          </label>
          <label>
            Panel height
            <select
              value={options.height}
              onChange={(event) => set("height", Number(event.target.value))}
            >
              <option value="320">320 px</option>
              <option value="360">360 px</option>
              <option value="420">420 px</option>
              <option value="460">460 px</option>
              <option value="620">620 px</option>
            </select>
          </label>
          <label>
            Language
            <select
              value={options.locale}
              onChange={(event) =>
                set("locale", event.target.value as PlaygroundOptions["locale"])
              }
            >
              <option value="en">English</option>
              <option value="ko">한국어</option>
              <option value="ar">العربية</option>
            </select>
          </label>
          <label>
            Reading direction
            <select
              value={options.direction}
              onChange={(event) =>
                set(
                  "direction",
                  event.target.value as PlaygroundOptions["direction"],
                )
              }
            >
              <option value="ltr">Left to right</option>
              <option value="rtl">Right to left</option>
            </select>
          </label>
          {toggles.map(([key, label]) => (
            <label className="check-label" key={key}>
              <input
                type="checkbox"
                checked={options[key]}
                onChange={(event) => set(key, event.currentTarget.checked)}
              />
              {label}
            </label>
          ))}
          <button
            type="button"
            className="plain-button"
            onClick={() => reset((n) => n + 1)}
          >
            Reset sample files
          </button>
        </aside>
        <div className="lab-output">
          <section aria-label="Playground preview" className="lab-preview">
            <FileBrowser
              key={revision}
              initialFiles={playgroundFiles}
              translations={options.locale === "ar" ? { ar } : undefined}
              locale={options.locale}
              view={options.view}
              onViewChange={(value) => set("view", value)}
              direction={options.direction}
              height={options.height}
              compact={options.compact}
              sidebar={options.sidebar ? undefined : false}
              readOnly={options.readOnly}
              allowFullscreen={options.fullscreen}
            />
          </section>
          <Code label="Playground JSX" content={playgroundCode(options)} />
        </div>
      </div>
    </>
  );
}
