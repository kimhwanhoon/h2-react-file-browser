import type { Entry } from "./entries.ts";

const MiB = 1024 * 1024;
/** Largest file in bytes that each preview reads. */
export const previewLimits: Record<PreviewKind, number> = {
  image: 25 * MiB,
  pdf: 25 * MiB,
  audio: 256 * MiB,
  video: 256 * MiB,
  code: MiB,
};
const textExtensions = new RegExp(
  "\\.(" +
    [
      "md|markdown|mdx|txt|text|tex|log|srt|vtt|diff|patch",
      "csv|tsv|json|jsonl|ndjson|json5|ya?ml|xml|toml|graphql|proto",
      "ini|conf|cfg|env|properties|gitignore|editorconfig",
      "html?|svg|css|scss|sass|less|vue|svelte|astro|[cm]?[jt]sx?",
      "py|rs|go|java|rb|php|kt|swift|cs|cpp|cc|c|hpp|h|lua|r|dart|scala|sql",
      "sh|bash|zsh|ps1|bat|tf|gradle",
    ].join("|") +
    ")$",
);
export type PreviewKind = "image" | "pdf" | "audio" | "video" | "code";
export function previewKind(item: Entry): PreviewKind | undefined {
  if (item.folder) return;
  const mime = item.mime?.split(";")[0].toLowerCase() ?? "";
  const name = item.name.toLowerCase();
  if (
    item.image ||
    /^image\/(png|jpeg|webp|gif|avif|bmp)$/.test(mime) ||
    /\.(jpe?g|png|webp|gif|avif|bmp)$/.test(name)
  )
    return "image";
  if (mime === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (
    mime.startsWith("audio/") ||
    /\.(mp3|wav|m4a|ogg|flac|aac|opus)$/.test(name)
  )
    return "audio";
  // Browsers report TypeScript sources as an MPEG transport stream.
  if (mime === "video/mp2t" && /\.[cm]?tsx?$/.test(name)) return "code";
  if (mime.startsWith("video/") || /\.(webm|m4v|mp4|mov|ogv)$/.test(name))
    return "video";
  if (
    item.body !== undefined ||
    mime.startsWith("text/") ||
    /^application\/(json|xml|yaml)$|^(application|image)\/[\w.-]+\+(json|xml)$/.test(
      mime,
    ) ||
    textExtensions.test(name) ||
    /^(readme|license|dockerfile|makefile)$/.test(name)
  )
    return "code";
}
export function tooLarge(
  item: Entry,
  kind: PreviewKind,
  limits: Readonly<Record<PreviewKind, number>> = previewLimits,
) {
  return (
    (item.size ?? 0) > limits[kind] ||
    (kind === "code" &&
      item.body !== undefined &&
      (item.body.length > limits.code ||
        new TextEncoder().encode(item.body).length > limits.code))
  );
}
