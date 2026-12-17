export function surfaceShortcut(
  e: Pick<
    KeyboardEvent,
    "key" | "isComposing" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey"
  >,
  editing: boolean,
) {
  if (editing || e.isComposing || e.altKey || e.shiftKey) return;
  if (e.ctrlKey || e.metaKey)
    return e.key.toLowerCase() === "k" ? "commands" : undefined;
  if (e.key === "/") return "search";
  if (e.key === " ") return "quick";
}
