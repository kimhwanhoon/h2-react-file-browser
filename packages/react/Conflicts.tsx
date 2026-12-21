import { useState } from "react";
import { FileName } from "./FileName";
import { useDrive } from "./controller";
import { useIntent, type IntentResult } from "./useIntent";

export interface ConflictChoice {
  id: string;
  label: string;
  disabled?: boolean;
}
export interface FileConflict {
  id: string;
  name: string;
  description?: string;
  choices: readonly ConflictChoice[];
}
export interface ConflictDecision {
  id: string;
  choice: string;
}
export interface ConflictOptions {
  items: readonly FileConflict[];
  onResolve: (decisions: readonly ConflictDecision[]) => IntentResult;
}

export function Conflicts({
  options,
  close,
}: {
  options: ConflictOptions;
  close: () => void;
}) {
  const { t, canEdit } = useDrive();
  const [picked, choose] = useState<ReadonlyMap<string, string>>(new Map());
  const { pending, message, submit } = useIntent(t("intentFailed"));
  const decisions = options.items.flatMap((item) => {
    const choice = picked.get(item.id);
    return choice && item.choices.some((c) => c.id === choice && !c.disabled)
      ? [{ id: item.id, choice }]
      : [];
  });
  const ready =
    canEdit &&
    options.items.length > 0 &&
    options.items.length === decisions.length &&
    decisions.length === new Set(decisions.map((d) => d.id)).size;
  return (
    <section className="advanced-panel" aria-busy={pending}>
      {!options.items.length && <p>{t("noConflicts")}</p>}
      <ul className="advanced-rows conflict-rows">
        {options.items.map((item) => (
          <li key={item.id}>
            <strong>
              <FileName name={item.name} />
            </strong>
            {item.description && <p>{item.description}</p>}
            <select
              aria-label={t("conflictFor", { name: item.name })}
              disabled={pending || !canEdit}
              value={decisions.find((d) => d.id === item.id)?.choice ?? ""}
              onChange={(e) => {
                const value = e.currentTarget.value;
                choose((old) => new Map(old).set(item.id, value));
              }}
            >
              <option value="">{t("chooseConflict")}</option>
              {item.choices.map((c) => (
                <option key={c.id} value={c.id} disabled={c.disabled}>
                  {c.label}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      {message && <p role="alert">{message}</p>}
      <button
        type="button"
        className="primary"
        disabled={!ready || pending}
        onClick={() =>
          ready && void submit(() => options.onResolve(decisions), close)
        }
      >
        {t("applyConflicts")}
      </button>
    </section>
  );
}
