import { ListChecks, X } from "lucide-react";
import { useDrive } from "./controller";
import { FileName } from "./FileName";
import { Icon } from "./shared";

export function BasketButton() {
  const { t, selected, selectionBasket, show } = useDrive();
  if (!selectionBasket) return null;
  return (
    <Icon
      icon={ListChecks}
      label={t("selectionBasket")}
      aria-haspopup="dialog"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        show({ type: "basket" });
      }}
    />
  );
}

export function SelectionBasket({ close }: { close: () => void }) {
  const {
    t,
    selectedEntries,
    selected,
    setSelected,
    tree,
    confirm,
    canConfirm,
    getSelectionItem,
  } = useDrive();
  return (
    <section className="advanced-panel">
      <p role="status">{t("selected", { count: selected.length })}</p>
      <ul className="advanced-rows basket-files">
        {selectedEntries.map((item) => {
          const path = tree
            .path(item.parent)
            .map((folder) => folder.name)
            .join(" / ");
          return (
            <li key={item.id}>
              <div>
                <FileName name={item.name} />
                <small>
                  <bdi>
                    {path ||
                      getSelectionItem(item.parent)?.name ||
                      (item.parent === "root" ? t("root") : "")}
                  </bdi>
                </small>
              </div>
              <Icon
                icon={X}
                label={t("removeSelectionItem", { name: item.name })}
                onClick={() =>
                  setSelected(selected.filter((id) => id !== item.id))
                }
              />
            </li>
          );
        })}
      </ul>
      <div className="intent-actions">
        <button
          type="button"
          className="outline"
          disabled={!selected.length}
          onClick={() => setSelected([])}
        >
          {t("clearSelection")}
        </button>
        {canConfirm && (
          <button
            type="button"
            className="primary"
            disabled={!selected.length}
            onClick={() => {
              confirm();
              close();
            }}
          >
            {t("confirmPick")}
          </button>
        )}
      </div>
    </section>
  );
}
