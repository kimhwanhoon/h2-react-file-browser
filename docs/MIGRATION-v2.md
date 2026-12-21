# Migrate from v1.9 to v2

v2 makes the headless and plugin APIs stable. An existing v1.9 integration can upgrade with the same React 19 host, stylesheet and import paths.

## Install v2

```sh
npm install h2-react-file-browser@2
```

Keep `import "h2-react-file-browser/style.css"` in your app. With Next.js App Router, import the stylesheet in your root layout and render the browser from a client component. See the [Next.js and React Hook Form example](https://github.com/kimhwanhoon/h2-react-file-browser/tree/v2.0.0/examples/next-app).

## Use the stable plugin names

Rename the `experimentalPlugins` prop to `plugins` and the imported `ExperimentalFileBrowserPlugin` type to `FileBrowserPlugin`. Keep your plugin ID, action keys and callbacks.

```tsx
import { FileBrowser, type FileBrowserPlugin } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

const plugin: FileBrowserPlugin = {
  id: "studio",
  toolbar: () => [{ id: "help", label: "Help", onSelect: () => console.log("Help selected") }],
};

export function StudioFiles() {
  return <FileBrowser plugins={[plugin]} initialFiles={[]} height={420} />;
}
```

v2 accepts both deprecated v1 names. If both props are supplied, `plugins` takes precedence. Pass `plugins={[]}` to clear the registrations. Menu IDs keep the `plugin:<id>:<key>` format.

## Keep your headless integration

Continue importing `useHeadlessFileBrowser` from `h2-react-file-browser/headless`. Existing state and action types work with v2. Your application still renders and styles its own controls and manages keyboard focus for custom views. The component, motion, core, locale, stylesheet and logo imports stay available.

## Verify the upgrade in your host

- Build the host with TypeScript and run its integration tests after the dependency update.
- Open a file and return to the previous folder or list. Check picker confirm and cancel inside forms, read-only presentation, and any custom toolbar or item menu actions.
- For controlled integrations, verify your `files`, selection and navigation callbacks in the host. Storage and access control remain host-owned.
- Check keyboard focus, the constrained panel size and any locales or custom styling you ship.

The release checks install v1.9.0 into a fresh host and upgrade that host to v2 while keeping its source unchanged. The public package is also checked with an independent Next.js App Router host.

## Roll back if your host needs more time

```sh
npm install h2-react-file-browser@1.9.0
```

Keep the v1 plugin names until the upgrade if you need to alternate between versions.
