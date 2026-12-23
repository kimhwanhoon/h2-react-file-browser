import { FileName } from "./FileName";
import { useState } from "react";
import { ChevronDown, RotateCw, X } from "./icons";
import { liveProgress, type ProgressProps } from "./progress";
import { useDrive } from "./controller";
import { Icon } from "./shared";
import { exits } from "./motionEffects";

export function ProgressPanel({
  fileProgress = [],
  onRetryFiles,
  onCancelFiles,
}: ProgressProps) {
  const { items, t, language } = useDrive();
  const [expanded, setExpanded] = useState(true);
  const rows = liveProgress(items, fileProgress);
  if (!rows.length) return null;
  const failed = rows
    .filter((x) => x.update.status === "failed")
    .map((x) => x.item.id);
  const completed = rows.filter((x) => x.update.status === "complete").length;
  const formatter = new Intl.NumberFormat(language, { style: "percent" });
  return (
    <section
      ref={exits}
      className="progress-panel"
      aria-label={t("activity")}
    >
      <div className="progress-head">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <ChevronDown />
          <span role="status">
            {t("activitySummary", {
              total: rows.length,
              completed,
              failed: failed.length,
            })}
          </span>
        </button>
        {!!failed.length && onRetryFiles && (
          <button type="button" onClick={() => onRetryFiles(failed)}>
            <RotateCw />
            {t("retryFailed")}
          </button>
        )}
      </div>
      {expanded && (
        <ul>
          {rows.map(({ item, update, percent }) => (
            <li key={item.id}>
              <strong title={item.name}>
                <FileName name={item.name} />
              </strong>
              {update.status === "active" ? (
                <>
                  <progress aria-label={item.name} value={percent} max={100} />
                  <small>
                    {percent === undefined
                      ? t("inProgress")
                      : formatter.format(percent / 100)}
                  </small>
                  {onCancelFiles && (
                    <Icon
                      icon={X}
                      label={t("cancelFile", { name: item.name })}
                      onClick={() => onCancelFiles([item.id])}
                    />
                  )}
                </>
              ) : update.status === "failed" ? (
                <>
                  <small className="progress-error">
                    {update.message || t("failed")}
                  </small>
                  {onRetryFiles && (
                    <Icon
                      icon={RotateCw}
                      label={t("retryFile", { name: item.name })}
                      onClick={() => onRetryFiles([item.id])}
                    />
                  )}
                </>
              ) : (
                <small>{t(update.status)}</small>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
