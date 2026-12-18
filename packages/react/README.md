# H2 React File Browser

Install with `pnpm add h2-react-file-browser` from npm. Use a React 19 app and an ESM-aware bundler. Supply entries and optional browser-readable previews. The host owns storage and access control. The UI defaults to English and includes Korean.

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

## Embed a small panel

```tsx
<FileBrowser initialFiles={entries} compact height={360} allowFullscreen />
```

The panel fills its parent’s width. Compact mode moves folders into a navigation drawer and uses 420px of height by default. Pass a number in pixels or a CSS height such as `"55vh"`. The optional fullscreen button expands this instance without losing the current folder, search or selection. It appears when the browser supports fullscreen and the page allows it. Embedded frames may need `allow="fullscreen"`.

TypeScript users can import `FileBrowserProps` and `Entry` from the package root. The optional `/core` and `/locales` subpaths require no additional installation.

Use `files` and `onFilesChange` to own the list or `readOnly` to restrict editing. The stylesheet includes Geist under the bundled SIL Open Font License.

[Documentation](https://github.com/kimhwanhoon/h2-react-file-browser#readme) · [API](https://github.com/kimhwanhoon/h2-react-file-browser/blob/main/ARCHITECTURE.md)
