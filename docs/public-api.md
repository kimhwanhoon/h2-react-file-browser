# Public API policy

H2 React File Browser follows [Semantic Versioning](https://semver.org/). The npm `exports` map and its published type declarations define the supported import paths. Use props, callbacks, public types and documented CSS variables as integration points.

| Entry | Contract |
| --- | --- |
| `h2-react-file-browser` | React component, public props, ref handle, extension types and UI helpers |
| `h2-react-file-browser/style.css` | Scoped styles and documented customization tokens |
| `h2-react-file-browser/headless` | Typed state and actions for host-rendered React interfaces |
| `h2-react-file-browser/motion` | Opt-in animated React component |
| `h2-react-file-browser/core` | Pure file data types and operations |
| `h2-react-file-browser/locales` | Catalog utilities and built-in English and Korean |
| `h2-react-file-browser/locales/{ar,de,es,fr,ja,zh-CN}` | Individually importable additional catalogs |
| `h2-react-file-browser/logo.svg` | Packaged logo asset |

React 19 remains the peer requirement. The package ships ESM and TypeScript declarations. The production package is checked with a React 19 host and a Next.js App Router host. The Next.js example demonstrates a client boundary with server-rendered initial output. The core and locales entries can also be called from server code. Browser verification covers Chromium, Firefox and WebKit.

English, left-to-right direction and grid view remain the defaults. Controlled files, selection and navigation continue to belong to the host. Native upload and permission props govern UI behavior. The host implements storage and authorization.

The v2 plugin contract uses `plugins` and `FileBrowserPlugin`. The v1 names are supported as deprecated aliases during v2. The documented `useHeadlessFileBrowser` hook keeps its v1.9 import path and public state/action types. Generated chunks, internal controllers and private CSS classes are implementation details.

## Documentation source

The official site builds from the workspace with `npm run docs:build`. GitHub Pages serves the generated `dist/site` under the repository path. The searchable prop reference uses the architecture table, and the version label and package links use the package manifest.
