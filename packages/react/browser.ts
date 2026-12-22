import { directoryParts, type DirectoryUpload } from "./intake";
import { nameKey, reserveName, type Entry } from "@h2-internal/core";
// Embedded documents may lack the secure-context randomUUID API.
export function newEntryId() {
  return (
    crypto.randomUUID?.() ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("")
  );
}
export function imported(
  files: readonly File[],
  parent: string,
  current: readonly Entry[],
  paths?: ReadonlyMap<File, string>,
) {
  const used = new Map<string, Set<string>>();
  const folders = new Map<string, Map<string, Entry>>();
  const entries: Entry[] = [];
  const uploads: DirectoryUpload[] = [];
  function names(id: string) {
    let names = used.get(id);
    if (!names) {
      names = new Set();
      used.set(id, names);
    }
    return names;
  }
  for (const item of current)
    if (!item.deleted) names(item.parent).add(nameKey(item.name));
  const date = Date.now();
  for (const file of files) {
    let target = parent;
    const relative: string[] = [];
    const path = paths && (paths.get(file) || file.webkitRelativePath);
    const sourceFolders = path ? directoryParts(path, file) : undefined;
    for (const segment of sourceFolders ?? []) {
      let children = folders.get(target);
      if (!children) {
        children = new Map();
        folders.set(target, children);
      }
      let folder = children.get(segment);
      if (!folder) {
        folder = {
          id: newEntryId(),
          parent: target,
          name: reserveName(segment, names(target), true),
          folder: true,
          date,
        };
        entries.push(folder);
        children.set(segment, folder);
      }
      target = folder.id;
      relative.push(folder.name);
    }
    const name = reserveName(file.name, names(target));
    const id = newEntryId();
    entries.push({
      id,
      parent: target,
      name,
      date: file.lastModified || date,
      size: file.size,
      mime: file.type,
      url: URL.createObjectURL(file),
      image: /^image\/(png|jpeg|webp|gif|avif|bmp)$/i.test(file.type),
    });
    uploads.push({
      entryId: id,
      file,
      relativePath: [...relative, name].join("/"),
      ...(sourceFolders && path ? { originalRelativePath: path } : {}),
    });
  }
  return { entries, uploads };
}
export function palette(img: HTMLImageElement): string[] {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, 48, 32);
  let pixels: Uint8ClampedArray;
  try {
    pixels = ctx.getImageData(0, 0, 48, 32).data;
  } catch {
    return [];
  }
  const bins = new Map<string, { rgb: number[]; count: number }>();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 120) continue;
    const rgb = Array.from(pixels.slice(i, i + 3));
    const bin = rgb.map((v) => v >> 5).join("");
    const sample = bins.get(bin) ?? { rgb, count: 0 };
    sample.count++;
    bins.set(bin, sample);
  }
  const picked: number[][] = [];
  for (const { rgb } of [...bins.values()].sort((a, b) => b.count - a.count)) {
    if (picked.every((c) => Math.hypot(...rgb.map((v, i) => v - c[i])) > 48))
      picked.push(rgb);
    if (picked.length === 5) break;
  }
  return picked
    .sort((a, b) => a[1] - b[1])
    .map(
      (c) =>
        "#" +
        c
          .map((v) => v.toString(16).padStart(2, "0"))
          .join("")
          .toUpperCase(),
    );
}
