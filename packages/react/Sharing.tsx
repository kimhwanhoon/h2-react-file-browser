import { useDialogFields } from "./useDialogFields";
import { FileName } from "./FileName";
import { useState } from "react";
import type { Entry } from "@h2-internal/core";
import { useDrive } from "./controller";
import { useIntent, type IntentResult } from "./useIntent";

export interface AccessChoice {
  id: string;
  label: string;
}
export interface ShareMember {
  id: string;
  name: string;
  role: string;
  locked?: boolean;
}
export type SharingIntent =
  | { type: "invite"; email: string; role: string }
  | { type: "role"; memberId: string; role: string }
  | { type: "remove"; memberId: string }
  | { type: "link"; access: string };
export interface SharingOptions {
  members: readonly ShareMember[];
  roles: readonly AccessChoice[];
  link?: { access: string; options: readonly AccessChoice[] };
  permissions?: Partial<Record<SharingIntent["type"], boolean>>;
  onChange?: (intent: SharingIntent) => IntentResult;
}
export function Sharing({ item }: { item: Entry }) {
  const { get, sharing, canEdit, allowed, t } = useDrive();
  const [email, setEmail] = useState("");
  const [choice, choose] = useState("");
  const { pending, message, submit } = useIntent(t("intentFailed"));
  const invite = useDialogFields(() => {
    if (!pending && email.trim() && role)
      dispatch({ type: "invite", email: email.trim(), role });
  });
  const file = get(item.id);
  const data =
    file && !file.deleted && allowed(file, "share")
      ? sharing?.(file)
      : undefined;
  if (!data || !file) return <p role="alert">{t("unavailableItem")}</p>;
  const { members, roles, link, onChange, permissions } = data;
  const editable = canEdit && allowed(file, "manageAccess") && !!onChange;
  const permit = (type: SharingIntent["type"]) =>
    editable && permissions?.[type] !== false;
  const role = roles.find((r) => r.id === choice)?.id ?? roles[0]?.id;
  function dispatch(intent: SharingIntent) {
    if (onChange && permit(intent.type))
      void submit(
        () => onChange(intent),
        () => {
          if (intent.type === "invite") setEmail("");
        },
      );
  }
  const options = (values: readonly AccessChoice[]) =>
    values.map((r) => (
      <option key={r.id} value={r.id}>
        {r.label}
      </option>
    ));
  return (
    <section className="advanced-panel share-panel" aria-busy={pending}>
      <strong>
        <FileName name={file.name} />
      </strong>
      {permit("invite") && role && (
        <div className="intent-actions dialog-fields" {...invite.fields}>
          <input
            aria-label={t("email")}
            placeholder={t("email")}
            type="email"
            form={invite.formId}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={pending}
          />
          <select
            aria-label={t("inviteRole")}
            value={role}
            onChange={(e) => choose(e.target.value)}
            disabled={pending}
          >
            {options(roles)}
          </select>
          <button
            type="button"
            className="primary"
            disabled={pending || !email.trim()}
            onClick={invite.apply}
          >
            {t("invite")}
          </button>
        </div>
      )}
      {message && <span role="alert">{message}</span>}
      <strong>{t("members")}</strong>
      {!members.length ? (
        <p>{t("noMembers")}</p>
      ) : (
        <ul className="advanced-rows">
          {members.map((m) => (
            <li key={m.id}>
              <div className="intent-actions">
                <bdi>{m.name}</bdi>
                {!m.locked && permit("role") && roles.length > 0 ? (
                  <select
                    aria-label={t("memberRole", { name: m.name })}
                    value={m.role}
                    disabled={pending}
                    onChange={(e) =>
                      dispatch({
                        type: "role",
                        memberId: m.id,
                        role: e.target.value,
                      })
                    }
                  >
                    {!roles.some((r) => r.id === m.role) && (
                      <option disabled value={m.role}>
                        {m.role}
                      </option>
                    )}
                    {options(roles)}
                  </select>
                ) : (
                  <small>
                    {roles.find((r) => r.id === m.role)?.label ?? m.role}
                  </small>
                )}
                {!m.locked && permit("remove") && (
                  <button
                    type="button"
                    className="outline"
                    aria-label={t("removeMember", { name: m.name })}
                    disabled={pending}
                    onClick={() => dispatch({ type: "remove", memberId: m.id })}
                  >
                    {t("revoke")}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {link && (
        <label className="intent-actions">
          {t("linkAccess")}
          <select
            disabled={!permit("link") || pending}
            value={link.access}
            onChange={(e) => dispatch({ type: "link", access: e.target.value })}
          >
            {options(link.options)}
          </select>
        </label>
      )}
    </section>
  );
}
