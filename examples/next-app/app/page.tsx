import Link from "next/link";
import type { Entry } from "h2-react-file-browser";
import { BrowserPanel } from "./panel";

const entries: Entry[] = [
  { id: "archive", parent: "root", name: "Archive", folder: true, date: 1 },
  {
    id: "notes",
    parent: "archive",
    name: "Notes.txt",
    body: "A local example",
    mime: "text/plain",
    size: 15,
    date: 2,
  },
];

export default function Page() {
  return (
    <>
      <h1>Project files</h1>
      <p>
        <Link href="/attachment-form">Attachment form example</Link>
      </p>
      <BrowserPanel entries={entries} />
    </>
  );
}
