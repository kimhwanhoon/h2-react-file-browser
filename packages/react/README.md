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

## Customize the sidebar

Pass `sidebar={false}` to reclaim the full width, including the splitter and mobile menu button. Pass a React element such as `sidebar={<MyNavigation />}` to replace the contents. Leave the prop out for the original folder tree.

![Studio Drive with a Photos collection, a badge showing nine images and a storage meter](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/a5619ec2a5f3bf7af962567301dd1922bd9fcc6b/docs/screenshots/sidebar.jpg)

The same panel can mix host collections and built-in links. This example filters the supplied files locally. Changing `datasetKey` resets the file browser when the collection changes.

```tsx
import { useState } from "react";
import { FileBrowser, type Entry, type SidebarOptions } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function Workspace({ files }: { files: Entry[] }) {
  const [imagesOnly, setImagesOnly] = useState(false);
  const photos = files.filter(file => file.image);
  const sidebar: SidebarOptions = {
    width: 240,
    collapsible: true,
    collapsibleSections: true,
    order: ["allFiles", "recent", "favorites", "trash"],
    activeId: imagesOnly ? "photos" : undefined,
    sections: [
      {
        id: "collections",
        label: "Collections",
        items: [
          { id: "studio", label: "Studio", onClick: () => setImagesOnly(false) },
          { id: "photos", label: "Photos", badge: photos.length,
            onClick: () => setImagesOnly(true) },
        ],
      },
      "navigation", "folders", "tags",
    ],
    storage: { used: 18 * 1024 ** 2, total: 50 * 1024 ** 2 },
  };
  return <FileBrowser sidebar={sidebar} datasetKey={imagesOnly ? "photos" : "studio"}
    initialFiles={imagesOnly ? photos : files} />;
}
```

- Set `allFiles`, `recent`, `favorites`, `trash`, `folders` or `tags` to `false` to hide a navigation entry. For example, `sidebar={{ favorites: false }}` keeps stars on cards. Use `features={{ favorites: false }}` to turn stars off everywhere.
- `order` lists the built-in links to show. `sections` sets the group order. Custom items take a unique `id`, a label, optional React `icon` and `badge`, and `onClick(id)`. Set `activeId` to mark a custom item. Use `onNavigate(id)` to clear it when a built-in destination is chosen.
- Set `collapsible` and `defaultCollapsed` to start with icons. The expanded width is limited to 176–380 px and the available panel space. Compact and narrow panels use a drawer, even with `header={false}`.
- `top` and `bottom` accept React content outside the scrolling menu. Storage values are bytes supplied by your app. Omit `total` for a text-only reading. Your app handles custom actions and permissions, including in read-only mode.

## Configure settings

Use `settings={{}}` for all built-in preferences. Omit the prop to keep the original Appearance dialog. Use `settings={false}`, `header={{ appearance: false }}` or `header={false}` to hide the entry and its command.

![Settings with theme, motion, file view, thumbnail size, language and a custom Show storage usage switch](https://raw.githubusercontent.com/kimhwanhoon/h2-react-file-browser/a5619ec2a5f3bf7af962567301dd1922bd9fcc6b/docs/screenshots/settings.jpg)

Choose the items in display order. A custom section can render any React component. Here the host stores the checkbox value and passes it back to the sidebar.

```tsx
import { useState } from "react";
import { FileBrowser, type Entry } from "h2-react-file-browser";

export function Preferences({ files }: { files: Entry[] }) {
  const [showUsage, setShowUsage] = useState(true);
  return (
    <FileBrowser
      initialFiles={files}
      sidebar={{ storage: showUsage ? { used: 2048, total: 8192 } : undefined }}
      settings={{
        items: [
          "theme", "reduceMotion", "view", "thumbnailSize", "language",
          {
            id: "workspace",
            label: "Workspace settings",
            render: () => (
              <label>
                <input type="checkbox" checked={showUsage}
                  onChange={event => setShowUsage(event.target.checked)} />
                Show storage usage
              </label>
            ),
          },
          "shortcuts",
        ],
      }}
    />
  );
}
```

To replace the dialog body, use `settings={{ render: context => <MySettings {...context} /> }}`. Both render callbacks receive a typed `SettingsContext` with `appearance`, `view`, `thumbnailSize`, `locale`, their setters, `readOnly` and `close()`. The dialog retains its title, close button, Escape handling and focus return. The host supplies translated custom labels and decides which values to persist.

View controls appear in the library, with thumbnail size available in grid view. Language is available when the language control is enabled and the locale can change. For a controlled `locale`, provide `onLocaleChange`. Existing `defaultAppearance` and `onAppearanceChange` props still apply.

Try the [offline examples](https://github.com/kimhwanhoon/h2-react-file-browser/releases/tag/v1.2.0) by opening **H2-Examples.html**, choosing **Configure**, then selecting **Workspace** under **Sidebar**. Open **Settings** to toggle the storage meter.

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
