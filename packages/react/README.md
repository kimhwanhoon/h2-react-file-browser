# H2 React File Browser

Browse, preview and organize files in a React 19 app. Bring your own file data and storage. H2 handles navigation, selection and local edits, with English and Korean built in.

![All files in grid view with four folders, photo thumbnails and a sidebar for favorites, trash and tags](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/28367b2b791f71f2035693bce5fc86112e1fb19d/docs/screenshots/library.jpg)

Use the slider above the photos to resize thumbnails, or switch to list or column view. Press `/` to search by name.

## Install

```sh
npm install h2-react-file-browser
```

Import the stylesheet once in a React 19 app with an ESM-aware bundler.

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

Use `initialFiles` for local edits or `files` and `onFilesChange` to manage state in your app. Your app controls access to the files it supplies.

## Customize the header

Give each browser its own identity with `branding`. This example replaces the H2 logo and name, keeps search and fullscreen, and hides three controls.

![Studio Drive with a green mountain logo, search, history and fullscreen above the file grid](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/108df5227f21dce1a5ce17a7ae5de2d668bb75ef/docs/screenshots/branding.jpg)

```tsx
<FileBrowser
  initialFiles={entries}
  branding={{ logo: "/studio.svg", name: "Studio Drive" }}
  header={{ language: false, appearance: false, organize: false }}
  allowFullscreen
/>
```

| Goal | Prop |
| --- | --- |
| Keep the default logo and change the name | `branding={{ name: "My Drive" }}` |
| Replace just the logo | `branding={{ logo: <img src="/mark.svg" alt="Acme" /> }}` |
| Show a name without a logo | `branding={{ logo: null, name: "Documents" }}` |
| Render your own component | `branding={<CompanyBrand />}` |
| Hide the logo and name | `branding={false}` |
| Hide search only | `header={{ search: false }}` |
| Remove the entire header | `header={false}` |

Omitted fields keep their defaults. Set either `logo` or `name` to `null` to remove it. A logo URL is decorative. For a logo that needs an accessible name, pass an image with alt text. TypeScript users can import `Branding` and `HeaderOptions` from the package root.

Hiding search clears the active filter. Hidden actions also disappear from the command palette. Hiding the header removes the fullscreen button, but narrow panels still have a folder menu beside the path. Compact mode hides branding until fullscreen. To restrict edits, use `readOnly`.

Try **Configure → Branding** and **Header controls** in [H2-Examples.html](https://github.com/kimhwanhoon/h2-react-file-browser/releases/latest/download/H2-Examples.html) after downloading it.

## Embed a small panel

Use `compact` to move the folder tree into a drawer and leave more room for files. In this 720px-wide panel, the menu on the left opens the tree and the button on the right expands just the browser.

![Compact file panel with one row of search and view controls, four folders and four photo thumbnails](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/28367b2b791f71f2035693bce5fc86112e1fb19d/docs/screenshots/compact.jpg)

```tsx
<FileBrowser initialFiles={entries} compact height={392} allowFullscreen />
```

The panel fills its parent’s width. Compact mode defaults to 420px high. Set `height` in pixels or pass a CSS length such as `"55vh"`. Switching to fullscreen preserves the folder, search and selection. The button appears where the browser and page allow fullscreen. An iframe may need `allow="fullscreen"`.

## Preview files

By default, the component leaves browser history to your app. Keep this default for router-managed pages or multiple panels. A standalone page with one browser can use `<FileBrowser initialFiles={files} previewHistory />` to close the preview with Back and reopen it with Forward. Comparing files uses one history entry and leaves the URL unchanged.

Open an image to see its size, tags and color palette. Use the arrow keys or the thumbnail strip to compare nearby files. Press `Escape` to return to the file you opened.

![Casa Sol.jpg in the dark preview with a filmstrip, file details and five sampled colors](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/28367b2b791f71f2035693bce5fc86112e1fb19d/docs/screenshots/preview.jpg)

## Move several files at once

Choose **Organize**, select files on the left, then choose a folder under **Move to**. The three photos shown here move together. In standalone mode, one undo restores all three.

![Three photos selected in the organizer with a selection summary above the destination folders](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/28367b2b791f71f2035693bce5fc86112e1fb19d/docs/screenshots/organize.png)

## Localize a read-only list

English is the default. Set `locale="ko"` for Korean labels and formatting. File names stay as supplied. Use `readOnly` to keep search and previews available while hiding editing controls.

![Korean read-only list showing the original English file names, thumbnails and sizes](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/28367b2b791f71f2035693bce5fc86112e1fb19d/docs/screenshots/korean.png)

```tsx
<FileBrowser
  initialFiles={photos}
  locale="ko"
  defaultView="list"
  compact
  height={360}
  readOnly
  allowFullscreen
/>
```

## API and examples

TypeScript users can import `FileBrowserProps` and `Entry` from the package root. The optional `/core` and `/locales` subpaths require no additional installation.

The stylesheet includes Geist under the bundled SIL Open Font License.

[Offline demos](https://github.com/kimhwanhoon/h2-react-file-browser/releases/latest) · [Documentation](https://github.com/kimhwanhoon/h2-react-file-browser#readme) · [API](https://github.com/kimhwanhoon/h2-react-file-browser/blob/main/ARCHITECTURE.md)
