# Folio for React

An MIT-licensed React 19 file manager. Supply entries and optional browser-readable previews. The host owns storage and access control. The UI defaults to English and includes Korean.

```tsx
import { FileManager } from "@folio/react";
import "@folio/react/style.css";

export function Example() {
  return (
    <FileManager
      initialFiles={[{ id: "1", name: "Notes.txt", parent: "root", date: 1, body: "Welcome" }]}
      features={{ trash: false }}
    />
  );
}
```

Use `files` and `onFilesChange` to own the list or `readOnly` to restrict editing. The stylesheet includes Geist under the bundled SIL Open Font License.

[Documentation](https://github.com/kimhwanhoon/folio-react#readme) · [API](https://github.com/kimhwanhoon/folio-react/blob/main/ARCHITECTURE.md)
