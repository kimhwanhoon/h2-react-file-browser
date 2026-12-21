import { useState } from "react";
import { Bookmark, X } from "lucide-react";
import { newEntryId } from "./browser";
import { useDrive } from "./controller";
import { savedSearchLimit } from "./savedSearchData";
import { Icon } from "./shared";
import { useDialogFields } from "./useDialogFields";

export function SavedSearchButton() {
  const { t, show, savedSearches } = useDrive();
  return (
    savedSearches && (
      <Icon
        icon={Bookmark}
        label={t("savedSearches")}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          show({ type: "savedSearches" });
        }}
      />
    )
  );
}

export function SavedSearches({ close }: { close: () => void }) {
  const {
    t,
    query,
    setQuery,
    applyFilters,
    filterValue,
    resetVisibleSelection,
    searches,
    changeSearches,
  } = useDrive();
  const [name, setName] = useState("");
  const valid =
    !!name.trim() &&
    (query.trim().length > 0 || Object.keys(filterValue).length > 0) &&
    searches.length < savedSearchLimit;
  const fields = useDialogFields(() => {
    if (!valid) return;
    changeSearches([
      ...searches,
      { id: newEntryId(), name: name.trim(), query, filters: filterValue },
    ]);
    setName("");
  });
  return (
    <div className="advanced-panel">
      <ul className="advanced-rows">
        {searches.map((search) => (
          <li key={search.id} className="intent-actions">
            <button
              type="button"
              className="outline"
              onClick={() => {
                setQuery(search.query);
                applyFilters(search.filters ?? {});
                resetVisibleSelection();
                close();
              }}
            >
              <bdi>{search.name}</bdi>
            </button>
            <Icon
              icon={X}
              label={t("removeSavedSearch", { name: search.name })}
              onClick={() =>
                changeSearches(searches.filter((item) => item.id !== search.id))
              }
            />
          </li>
        ))}
      </ul>
      <div className="dialog-fields" {...fields.fields}>
        <label>
          {t("name")}
          <input
            form={fields.formId}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
          />
        </label>
        <button
          type="button"
          className="primary"
          disabled={!valid}
          onClick={fields.apply}
        >
          {t("saveSearch")}
        </button>
      </div>
    </div>
  );
}
