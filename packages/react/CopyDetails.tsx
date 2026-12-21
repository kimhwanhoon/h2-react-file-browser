import { useState } from "react";
import type { Entry } from "@h2-internal/core";
import { useDrive } from "./controller";

export type ClipboardFormat = "names" | "paths" | "links";
export interface CopyDetailsOptions {
  formats?: readonly ClipboardFormat[];
  getLink?: (item: Entry) => string | undefined;
}

export function CopyDetails({
  ids,
  options,
}: {
  ids: readonly string[];
  options: CopyDetailsOptions;
}) {
  const { t, getSelectionItem, allowed, container } = useDrive();
  const [fallback, setFallback] = useState("");
  const [message, setMessage] = useState("");
  const rows = ids.flatMap((id) => getSelectionItem(id) ?? []);
  const available =
    rows.length > 0 &&
    rows.length === ids.length &&
    rows.every((item) => !item.deleted && allowed(item, "copy"));
  const formats = (options.formats ?? ["names", "paths", "links"]).filter(
    (kind) => kind !== "links" || !!options.getLink,
  );
  const links =
    available && formats.includes("links")
      ? rows.map((item) => options.getLink?.(item) ?? "")
      : [];
  function path(item: Entry) {
    const parts = [item.name];
    const seen = new Set([item.id]);
    let parent = item.parent;
    while (parent !== "root" && !seen.has(parent)) {
      const current = getSelectionItem(parent);
      if (!current) break;
      seen.add(parent);
      parts.unshift(current.name);
      parent = current.parent;
    }
    return parts.join("/");
  }
  async function copy(format: ClipboardFormat) {
    if (!available) return;
    const value = (
      format === "links"
        ? links
        : rows.map((item) => (format === "paths" ? path(item) : item.name))
    ).join("\n");
    setFallback("");
    setMessage("");
    try {
      const clipboard =
        container.current?.ownerDocument.defaultView?.navigator.clipboard;
      if (!clipboard) throw Error();
      await clipboard.writeText(value);
      setMessage(t("clipboardCopied"));
    } catch {
      setFallback(value);
      setMessage(t("clipboardManual"));
    }
  }
  const labels = {
    names: "copyNames",
    paths: "copyPaths",
    links: "copyLinks",
  } as const;
  return (
    <div className="advanced-panel">
      <div className="intent-actions">
        {[...new Set(formats)].map((format) => (
          <button
            type="button"
            className="outline"
            key={format}
            disabled={
              !available ||
              (format === "links" && links.some((link) => !link.trim()))
            }
            onClick={() => void copy(format)}
          >
            {t(labels[format])}
          </button>
        ))}
      </div>
      {available && <p role="status">{message}</p>}
      {available && fallback && (
        <textarea
          aria-label={t("copyDetails")}
          value={fallback}
          rows={4}
          readOnly
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}
