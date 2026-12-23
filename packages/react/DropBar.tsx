import {
  useCallback,
  useLayoutEffect,
  useSyncExternalStore,
  useRef,
} from "react";
import { useDrive } from "./controller";
import { leave } from "./motionEffects";
import type { Transfers } from "./transfers";

export function DropBar({ config }: { config: Transfers }) {
  const { t, canBatch, getSelectionItem } = useDrive();
  const { channel, panelId, targets = [] } = config;
  const active = useSyncExternalStore(
    channel.subscribe,
    channel.snapshot,
    () => undefined,
  );
  const ref = useRef<HTMLDivElement>(null);
  const attach = useCallback((node: HTMLDivElement) => {
    ref.current = node;
    return () => {
      ref.current = null;
      leave(node);
    };
  }, []);
  const source = active?.sourcePanel === panelId;
  useLayoutEffect(() => () => channel.finish(panelId), [channel, panelId]);
  useLayoutEffect(() => {
    if (!source || !active) return;
    if (
      !canBatch([...active.ids], "move") ||
      active.ids.some((id) => {
        const item = getSelectionItem(id);
        return !item || item.deleted;
      })
    ) {
      channel.cancel();
      return;
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        channel.cancel();
      }
    }
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [channel, source, active, canBatch, getSelectionItem]);
  useLayoutEffect(() => {
    if (ref.current) return channel.register(ref.current);
  }, [channel, active]);
  if (!active || (!targets.length && !source)) return null;
  return (
    <div
      ref={attach}
      className="drop-bar"
      role="group"
      aria-label={t("sendTo")}
    >
      {source && (
        <span role="status">
          {t("chooseTarget", { count: active.ids.length })}
        </span>
      )}
      {targets.map((target) => {
        const payload = {
          sourcePanel: active.sourcePanel,
          ids: active.ids,
          targetPanel: panelId,
          targetId: target.id,
        };
        const valid = () => target.canDrop?.(payload) ?? true;
        const ok = valid();
        function deliver() {
          if (channel.snapshot() !== active) return;
          const allowed = valid();
          channel.cancel();
          if (allowed) target.onDrop(payload);
        }
        return (
          <button
            type="button"
            key={target.id}
            className="outline"
            aria-disabled={!ok}
            data-drop={ok ? "valid" : "rejected"}
            onClick={() => {
              if (active.trigger && ok) deliver();
            }}
            onDragOver={(e) => {
              if (
                active.trigger ||
                !e.dataTransfer.types.includes("application/x-h2fb")
              )
                return;
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = ok ? "move" : "none";
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (
                !active.trigger &&
                e.dataTransfer.getData("application/x-h2fb") === "files"
              )
                deliver();
            }}
          >
            {target.label}
            {!ok && " · " + t("notAllowed")}
          </button>
        );
      })}
      {source && (
        <button
          type="button"
          className="outline"
          onClick={() => channel.cancel()}
        >
          {t("cancelPick")}
        </button>
      )}
    </div>
  );
}
