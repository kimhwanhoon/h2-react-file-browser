import { useState } from "react";
import { FileBrowser } from "h2-react-file-browser";
import { playgroundFiles } from "./playgroundData";

export function HostIntegration() {
  const [files, setFiles] = useState(playgroundFiles);
  const [readOnly, setReadOnly] = useState(true);
  const [dark, setDark] = useState(false);
  const [activity, setActivity] = useState("");
  const [inFlight, setInFlight] = useState(0);

  return (
    <section id="host-controls" aria-labelledby="host-controls-title">
      <div className="article">
        <h2 id="host-controls-title">Host-controlled file browser</h2>
        <p>
          Open the Design folder menu in read-only mode to use it as a source.
          Switch to editing and open a file menu to try permanent deletion on
          the sample files. The host simulates a short request so you can see
          the target become unavailable while the other files stay interactive.
          Change the host theme to see the panel update in place.
        </p>
      </div>
      <div className="lab-layout">
        <aside className="lab-controls" aria-label="Host settings">
          <h2>Host settings</h2>
          <label className="check-label">
            <input
              type="checkbox"
              checked={readOnly}
              onChange={(event) => {
                setReadOnly(event.currentTarget.checked);
              }}
            />
            Read-only source
          </label>
          <label className="check-label">
            <input
              type="checkbox"
              checked={dark}
              onChange={(event) => {
                setDark(event.currentTarget.checked);
              }}
            />
            Dark host theme
          </label>
          <button
            type="button"
            className="plain-button"
            disabled={inFlight > 0}
            onClick={() => {
              setFiles(playgroundFiles);
              setActivity("");
            }}
          >
            Restore sample files
          </button>
          <p role="status">{activity}</p>
        </aside>
        <div className="lab-preview">
          <FileBrowser
            files={files}
            readOnly={readOnly}
            deleteMode="permanent"
            appearance={{ theme: dark ? "dark" : "light", reduceMotion: false }}
            defaultView="list"
            sidebar={false}
            height={350}
            compact
            itemMenu={{
              actions: ({ entries }) =>
                entries.length === 1 && entries[0].folder
                  ? [
                      {
                        id: "use-source",
                        label: "Use folder as source",
                        allowInReadOnly: true,
                        onSelect: () =>
                          setActivity("Source folder: " + entries[0].name),
                      },
                    ]
                  : [],
            }}
            onFileAction={(action) => {
              if (action.type !== "delete") {
                setFiles([...action.nextFiles]);
                return;
              }

              setInFlight((count) => count + 1);
              return new Promise<void>((resolve) => {
                setTimeout(() => {
                  const removed = new Set(action.ids);
                  setFiles((current) =>
                    current.filter((entry) => !removed.has(entry.id)),
                  );
                  setActivity("Deleted: " + action.requestedIds.join(", "));
                  setInFlight((count) => count - 1);
                  resolve();
                }, 1000);
              });
            }}
          />
        </div>
      </div>
    </section>
  );
}
