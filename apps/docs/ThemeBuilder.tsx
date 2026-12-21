import { useState } from "react";
import { FileBrowser, type ThemePreset } from "h2-react-file-browser";
import { Code } from "./Code";
import { PageTitle } from "./Guides";
import { playgroundFiles } from "./playgroundData";

const presets: Record<ThemePreset, string> = {
  default: "Default",
  minimal: "Minimal",
  corporate: "Corporate",
  soft: "Soft",
  monochrome: "Monochrome",
};
const initialColor = "#3157d4";

function themeCode(
  preset: ThemePreset,
  primaryColor: string,
  compact: boolean,
) {
  return [
    'import { FileBrowser, type Entry } from "h2-react-file-browser";',
    'import "h2-react-file-browser/style.css";',
    "",
    "export default function App({ files }: { files: Entry[] }) {",
    "  return (",
    "    <FileBrowser",
    "      initialFiles={files}",
    "      height={320}",
    '      defaultView="list"',
    "      sidebar={false}",
    ...(compact ? ["      compact"] : []),
    "      settings={{",
    "        themeEditor: {",
    '          value: { preset: "' +
      preset +
      '", primaryColor: "' +
      primaryColor +
      '" },',
    "          preset: false,",
    "          primaryColor: false,",
    "        },",
    "      }}",
    "    />",
    "  );",
    "}",
  ].join("\n");
}

export function ThemeBuilder() {
  const [preset, setPreset] = useState<ThemePreset>("default");
  const [input, setInput] = useState(initialColor);
  const [color, setColor] = useState(initialColor);
  const [compact, setCompact] = useState(true);
  const valid = /^#[0-9a-f]{6}$/i.test(input);
  function updateColor(value: string) {
    setInput(value);
    if (/^#[0-9a-f]{6}$/i.test(value)) setColor(value.toLowerCase());
  }

  return (
    <>
      <PageTitle eyebrow="Appearance" title="Theme builder">
        Set a primary color and a preset, compare the light and dark results,
        and copy the React settings for your app.
      </PageTitle>
      <div className="lab-layout">
        <aside className="lab-controls" aria-label="Theme settings">
          <h2>Theme settings</h2>
          <label>
            Theme preset
            <select
              value={preset}
              onChange={(event) => setPreset(event.target.value as ThemePreset)}
            >
              {Object.entries(presets).map(([name, label]) => (
                <option key={name} value={name}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Primary color
            <input
              type="color"
              value={color}
              onChange={(event) => updateColor(event.currentTarget.value)}
            />
          </label>
          <label>
            Hex color
            <input
              type="text"
              spellCheck={false}
              value={input}
              aria-invalid={!valid}
              aria-describedby={valid ? undefined : "theme-color-error"}
              onChange={(event) => updateColor(event.currentTarget.value)}
            />
          </label>
          {!valid && (
            <p role="alert" id="theme-color-error">
              Enter a six-digit hex color such as #3157d4.
            </p>
          )}
          <label className="check-label">
            <input
              type="checkbox"
              checked={compact}
              onChange={(event) => setCompact(event.currentTarget.checked)}
            />
            Compact panels
          </label>
          <button
            type="button"
            className="plain-button"
            onClick={() => {
              setPreset("default");
              updateColor(initialColor);
              setCompact(true);
            }}
          >
            Reset theme
          </button>
        </aside>
        <div className="lab-output">
          <div className="theme-previews">
            {(["light", "dark"] as const).map((theme) => {
              const label =
                theme === "light" ? "Light preview" : "Dark preview";
              return (
                <section key={theme} aria-label={label} className="lab-preview">
                  <h2>{label}</h2>
                  <FileBrowser
                    initialFiles={playgroundFiles}
                    defaultAppearance={{ theme }}
                    defaultView="list"
                    height={320}
                    sidebar={false}
                    compact={compact}
                    header={{ appearance: false }}
                    settings={{
                      themeEditor: {
                        value: { preset, primaryColor: color },
                        preset: false,
                        primaryColor: false,
                      },
                    }}
                  />
                </section>
              );
            })}
          </div>
          <Code label="Theme JSX" content={themeCode(preset, color, compact)} />
        </div>
      </div>
    </>
  );
}
