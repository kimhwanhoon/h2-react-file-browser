# Folio

An offline React 19 file manager prototype. Use Node 22.18.0 and pnpm.

```sh
pnpm install
pnpm build
```

Open Folio.html in a browser. Select a file to preview it. Use the back arrow or Escape to return. Organize opens the bulk move workspace with your selection. Done returns to the library. Reloading resets files and edits.

## Add a language

1. Copy `locales/en.json` to a BCP 47 filename, for example `locales/fr.json`.
2. Set `languageName` to the language's own name, for example `Français`. Translate the values. Keep the keys and the placeholders in braces. Omit unfinished keys to use English.
3. Run `pnpm build`. The build automatically bundles each language and lists it in the header. Check search, sorting, file counts, dialogs, dates and narrow screens in the new language.

The English catalog defines the message keys. A value can be a string or a plural object with an `other` form and optional CLDR categories such as `one`, `few` and `many`. For example:

```json
{
  "languageName": "Français",
  "fileCount": { "one": "{count} fichier", "other": "{count} fichiers" },
  "renameItem": "Renommer {name}"
}
```

Use `t("fileCount", { count })` from `useDrive()` in a component. Supply raw numbers for plural selection. The app uses Intl for dates, numbers, plural forms and filename sorting. Keep file names, tag IDs, folder IDs and user content independent of the UI language. English is the default even when the browser is set to another language. The explicit choice is stored as `folio.locale` when localStorage is available. The current layouts have been checked for English and Korean, both left-to-right languages.

## Source

- app.jsx contains the library, preview, bulk organizer, dialogs and file commands.
- model.js creates sample content, imports local files and extracts image colors.
- i18n.js handles locale choice and formatting. build.mjs reads the JSON catalogs and supplies FOLIO_CATALOGS to esbuild.
- style.css contains shared and responsive styles.
- assets contains generated photos and Geist fonts. See notices.txt and assets/Geist-LICENSE.txt for license notices.

The UI and extension points were informed by [SVAR React File Manager](https://github.com/svar-widgets/react-filemanager).
