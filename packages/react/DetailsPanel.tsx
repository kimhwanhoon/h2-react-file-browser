import type { Entry } from "@h2-internal/core";
import type { ReactNode } from "react";
import { X } from "./icons";
import { FileName } from "./FileName";
import { useDrive } from "./controller";
import { Icon } from "./shared";
import { exits } from "./motionEffects";
import { attempt } from "./attempt";
import { HostBoundary } from "./HostContent";

export interface DetailsPanelOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  render?: (item: Entry) => ReactNode;
}

export function DetailsPanel({
  id,
  options,
  close,
}: {
  id: string;
  options: DetailsPanelOptions;
  close: () => void;
}) {
  const { t, get, bytes, stamp, selected, places } = useDrive();
  const item = selected.length === 1 ? get(selected[0]) : undefined;
  return (
    <section ref={exits} className="file-details" id={id} aria-labelledby={id + "-title"}>
      <div className="file-details-heading">
        <h3 id={id + "-title"}>{t("details")}</h3>
        <Icon label={t("closeInfo")} icon={X} onClick={close} />
      </div>
      {item ? (
        <>
          <strong>
            <FileName name={item.name} />
          </strong>
          <dl>
            <dt>{t("location")}</dt>
            <dd>
              <bdi>{get(item.parent)?.name ?? places.root}</bdi>
            </dd>
            {!item.folder && (
              <>
                <dt>{t("fileSize")}</dt>
                <dd>{bytes(item.size)}</dd>
              </>
            )}
            <dt>{t("modified")}</dt>
            <dd>{stamp(item.date)}</dd>
          </dl>
          {options.render && (
            <HostBoundary reset={item}>
              {attempt(() => options.render!(item))}
            </HostBoundary>
          )}
        </>
      ) : (
        <p>{t("selected", { count: selected.length })}</p>
      )}
    </section>
  );
}
