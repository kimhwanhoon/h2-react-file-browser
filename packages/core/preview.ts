import type { Entry } from "./entries.ts";

const MiB = 1024 * 1024;
export const previewLimits = {
  image: 25 * MiB,
  pdf: 25 * MiB,
  audio: 256 * MiB,
  video: 256 * MiB,
  code: MiB,
};
export type PreviewKind = keyof typeof previewLimits;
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
  if (mime.startsWith("video/") || /\.(webm|m4v|mp4|mov|ogv)$/.test(name))
    return "video";
  if (
    item.body !== undefined ||
    mime.startsWith("text/") ||
    /\.(html?|svg|md|txt|css|scss|[cm]?[jt]sx?|py|rs|go|java|rb|sh|sql|ya?ml|json|xml|csv|toml|log|ini|cpp|c|h)$/.test(
      name,
    )
  )
    return "code";
}
export function tooLarge(item: Entry, kind: PreviewKind) {
  return (
    (item.size ?? 0) > previewLimits[kind] ||
    (kind === "code" &&
      item.body !== undefined &&
      (item.body.length > previewLimits.code ||
        new TextEncoder().encode(item.body).length > previewLimits.code))
  );
}
