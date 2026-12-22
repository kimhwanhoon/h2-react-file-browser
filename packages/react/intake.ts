export interface UploadOptions {
  accept?: readonly string[];
  maxFileSize?: number;
  maxFiles?: number;
  allowMultiple?: boolean;
  allowFolders?: boolean;
  preserveStructure?: boolean;
}
export interface DirectoryUpload {
  entryId: string;
  file: File;
  relativePath: string;
  /** Validated source path before names are allocated in the destination. */
  originalRelativePath?: string;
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
  const type = mime?.split(";")[0].trim().toLowerCase() ?? "";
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
export function directoryParts(path: string, file: File) {
  const segments = path.split("/");
  if (
    segments.length < 2 ||
    segments.length > 129 ||
    segments.at(-1) !== file.name ||
    segments.some(
      (part) =>
        !part.trim() ||
        part === "." ||
        part === ".." ||
        part.includes(String.fromCharCode(0)) ||
        part.includes(String.fromCharCode(92)),
    )
  )
    return;
  return segments.slice(0, -1);
}

export function validateFiles(
  input: readonly File[],
  options: UploadOptions = {},
  rejected: UploadRejection[] = [],
  paths: ReadonlyMap<File, string> = new Map(),
) {
  const files: File[] = [];
  const limit = Math.min(
    options.allowMultiple === false ? 1 : Infinity,
    Math.max(0, Math.floor(options.maxFiles ?? Infinity)),
  );
  for (const file of input) {
    const path = paths.get(file) || file.webkitRelativePath;
    const reason =
      path &&
      (!options.allowFolders ||
        (options.preserveStructure && !directoryParts(path, file)))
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
  const paths = new Map<File, string>();
  const items = Array.from(data.items ?? [])
    .filter((i) => i.kind === "file")
    .map((i) => ({ entry: i.webkitGetAsEntry?.(), file: i.getAsFile() }));
  async function walk(entry: FileSystemEntry, parent = ""): Promise<void> {
    try {
      if (entry.isFile) {
        const file = await new Promise<File>((ok, fail) =>
          (entry as FileSystemFileEntry).file(ok, fail),
        );
        files.push(file);
        if (parent) paths.set(file, parent + file.name);
      } else if (!allowFolders)
        rejected.push({ name: entry.name, reason: "folder" });
      else {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        for (;;) {
          const entries = await new Promise<FileSystemEntry[]>((ok, fail) =>
            reader.readEntries(ok, fail),
          );
          if (!entries.length) break;
          for (const child of entries)
            await walk(child, parent + entry.name + "/");
        }
      }
    } catch {
      rejected.push({ name: entry.name, reason: "unreadable" });
    }
  }
  if (!items.length) return { files: Array.from(data.files), rejected, paths };
  for (const { entry, file } of items) {
    if (entry?.isDirectory) await walk(entry);
    else if (file) files.push(file);
    else if (entry) await walk(entry);
  }
  return { files, rejected, paths };
}
