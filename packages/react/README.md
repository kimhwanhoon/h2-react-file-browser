# H2 React File Browser

Install with `pnpm add h2-react-file-browser` from npm once published. Use a React 19 app and an ESM-aware bundler. Supply entries and optional browser-readable previews. The host owns storage and access control. The UI defaults to English and includes Korean.

```tsx
import { FileBrowser } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function Example() {
  return (
    <FileBrowser
      initialFiles={[{ id: "1", name: "Notes.txt", parent: "root", date: 1, body: "Welcome" }]}
      features={{ trash: false }}
    />
  );
}
```

TypeScript users can import `FileBrowserProps` and `Entry` from the package root. The optional `/core` and `/locales` subpaths require no additional installation.

Use `files` and `onFilesChange` to own the list or `readOnly` to restrict editing. The stylesheet includes Geist under the bundled SIL Open Font License.

[Documentation](https://github.com/kimhwanhoon/h2-react-file-browser#readme) · [API](https://github.com/kimhwanhoon/h2-react-file-browser/blob/main/ARCHITECTURE.md)
