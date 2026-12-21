"use client";

import { FileBrowser, type Entry } from "h2-react-file-browser";
import { useState } from "react";

export function BrowserPanel({ entries }: { entries: Entry[] }) {
  const [folder, setFolder] = useState("root");
  return (
    <FileBrowser
      files={entries}
      currentFolderId={folder}
      onFolderChange={setFolder}
      height={460}
      readOnly
      defaultView="list"
    />
  );
}
