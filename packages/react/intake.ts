export interface UploadOptions {
  accept?: readonly string[];
  maxFileSize?: number;
  maxFiles?: number;
  allowMultiple?: boolean;
  allowFolders?: boolean;
}
export interface UploadRejection {
  name: string;
  file?: File;
  reason: "type" | "size" | "count" | "folder" | "unreadable";
}
export function accepts(
  name: string,
  mime: string | undefined,
  patterns?: readonly string[],
) {
  const type = mime?.toLowerCase() ?? "";
  return (
    !patterns?.length ||
    patterns.some((pattern) => {
      const rule = pattern.trim().toLowerCase();
      if (!rule) return false;
      if (rule.startsWith(".")) return name.toLowerCase().endsWith(rule);
      if (rule === "*/*") return true;
      return rule.endsWith("/*")
        ? type.startsWith(rule.slice(0, -1))
        : type === rule;
    })
  );
}
export function validateFiles(
  input: readonly File[],
  options: UploadOptions = {},
  rejected: UploadRejection[] = [],
) {
  const files: File[] = [];
  const limit = Math.min(
    options.allowMultiple === false ? 1 : Infinity,
    Math.max(0, Math.floor(options.maxFiles ?? Infinity)),
  );
  for (const file of input) {
    const reason =
      file.webkitRelativePath && !options.allowFolders
        ? "folder"
        : !accepts(file.name, file.type, options.accept)
          ? "type"
          : file.size > (options.maxFileSize ?? Infinity)
            ? "size"
            : files.length >= limit
              ? "count"
              : null;
    if (reason) rejected.push({ file, name: file.name, reason });
    else files.push(file);
  }
  return { files, rejected };
}

// Read directory entries in batches. The browser only exposes handles during drop.
export async function collectDrop(data: DataTransfer, allowFolders: boolean) {
  const files: File[] = [],
    rejected: UploadRejection[] = [];
  const items = Array.from(data.items ?? [])
    .filter((i) => i.kind === "file")
    .map((i) => ({ entry: i.webkitGetAsEntry?.(), file: i.getAsFile() }));
  async function walk(entry: FileSystemEntry): Promise<void> {
    try {
      if (entry.isFile) {
        files.push(
          await new Promise<File>((ok, fail) =>
            (entry as FileSystemFileEntry).file(ok, fail),
          ),
        );
      } else if (!allowFolders)
        rejected.push({ name: entry.name, reason: "folder" });
      else {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        for (;;) {
          const entries = await new Promise<FileSystemEntry[]>((ok, fail) =>
            reader.readEntries(ok, fail),
          );
          if (!entries.length) break;
          for (const child of entries) await walk(child);
        }
      }
    } catch {
      rejected.push({ name: entry.name, reason: "unreadable" });
    }
  }
  if (!items.length) return { files: Array.from(data.files), rejected };
  for (const { entry, file } of items) {
    if (entry?.isDirectory) await walk(entry);
    else if (file) files.push(file);
    else if (entry) await walk(entry);
  }
  return { files, rejected };
}
