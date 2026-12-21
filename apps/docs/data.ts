export interface DocsData {
  version: string;
  api: { id: string; name: string; description: string }[];
  changelog: string;
  migration: string;
}
declare const __H2_DOCS__: DocsData;
export const docs = __H2_DOCS__;
export const repo = "https://github.com/kimhwanhoon/h2-react-file-browser";
export const release = repo + "/releases/tag/v" + docs.version;
export const examples =
  repo + "/releases/download/v" + docs.version + "/H2-Examples.html";
export const packagePage =
  "https://www.npmjs.com/package/h2-react-file-browser/v/" + docs.version;
