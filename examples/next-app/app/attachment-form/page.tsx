import type { Entry } from "h2-react-file-browser";
import { AttachmentForm } from "./form";

const files: Entry[] = [
  {
    id: "cover",
    parent: "root",
    name: "Cover.jpg",
    size: 12500,
    mime: "image/jpeg",
    date: 3,
  },
  {
    id: "banner",
    parent: "root",
    name: "Banner.png",
    size: 6400,
    mime: "image/png",
    date: 2,
  },
  {
    id: "notes",
    parent: "root",
    name: "Notes.txt",
    size: 100,
    mime: "text/plain",
    date: 1,
  },
];

export default function AttachmentsPage() {
  return (
    <>
      <h1>Article attachments</h1>
      <AttachmentForm files={files} />
    </>
  );
}
