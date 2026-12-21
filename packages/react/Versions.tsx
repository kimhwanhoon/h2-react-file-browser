import { FileName } from "./FileName";
import type { ReactNode } from "react";
import type { Entry } from "@h2-internal/core";
import { useDrive } from "./controller";
import { useIntent, type IntentResult } from "./useIntent";

export interface FileVersion {
  id: string;
  author: string;
  date: number;
  size: number;
  label?: string;
  metadata?: ReactNode;
  current?: boolean;
  permissions?: Partial<Record<"preview" | "download" | "restore", boolean>>;
}
export interface VersionHistory {
  versions: readonly FileVersion[];
  loading?: boolean;
  error?: string;
  onRetry?: () => IntentResult;
  onPreview?: (version: FileVersion) => IntentResult;
  onDownload?: (version: FileVersion) => IntentResult;
  onRestore?: (version: FileVersion) => IntentResult;
}
export function Versions({ item }: { item: Entry }) {
  const { t, stamp, bytes, versionHistory, allowed, canEdit, get } = useDrive();
  const { pending, message, submit } = useIntent(t("intentFailed"));
  const file = get(item.id);
  const data =
    file && !file.deleted && !file.folder && allowed(file, "versions")
      ? versionHistory?.(file)
      : undefined;
  if (!data || !file) return <p role="alert">{t("unavailableItem")}</p>;
  const { versions, onPreview, onDownload, onRestore, onRetry } = data;
  return (
    <section className="advanced-panel" aria-busy={pending || !!data.loading}>
      <strong>
        <FileName name={file.name} />
      </strong>
      {message && <span role="alert">{message}</span>}
      {data.loading ? (
        <p role="status">{t("loadingFiles")}</p>
      ) : data.error ? (
        <>
          <span role="alert">{data.error}</span>
          {onRetry && (
            <button
              type="button"
              className="outline"
              disabled={pending}
              onClick={() => submit(onRetry)}
            >
              {t("retry")}
            </button>
          )}
        </>
      ) : !versions.length ? (
        <p role="status">{t("noVersions")}</p>
      ) : (
        <ul className="advanced-rows">
          {versions.map((v) => (
            <li key={v.id}>
              <strong>
                {v.label ?? v.id}{" "}
                {v.current && <small>· {t("currentVersion")}</small>}
              </strong>
              <small>
                <bdi>{v.author}</bdi> · {stamp(v.date)} · {bytes(v.size)}
              </small>
              {v.metadata}
              <div className="intent-actions">
                {onPreview &&
                  allowed(file, "preview") &&
                  v.permissions?.preview !== false && (
                    <button
                      type="button"
                      className="outline"
                      disabled={pending}
                      onClick={() => submit(() => onPreview(v))}
                    >
                      {t("preview")}
                    </button>
                  )}
                {onDownload &&
                  allowed(file, "download") &&
                  v.permissions?.download !== false && (
                    <button
                      type="button"
                      className="outline"
                      disabled={pending}
                      onClick={() => submit(() => onDownload(v))}
                    >
                      {t("download")}
                    </button>
                  )}
                {canEdit &&
                  !v.current &&
                  onRestore &&
                  allowed(file, "restoreVersion") &&
                  v.permissions?.restore !== false && (
                    <button
                      type="button"
                      className="outline"
                      disabled={pending}
                      onClick={() => submit(() => onRestore(v))}
                    >
                      {t("restoreVersion")}
                    </button>
                  )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
