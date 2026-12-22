const defaults = {
  search: "/",
  commands: "Mod+K",
  quick: "Space",
  help: "?",
  selectAll: "Mod+A",
  copy: "Mod+C",
  cut: "Mod+X",
  paste: "Mod+V",
  trash: "Delete",
  undo: "Mod+Z",
  redo: "Mod+Shift+Z",
  back: "Alt+ArrowLeft",
  forward: "Alt+ArrowRight",
} as const;
export type ShortcutCommand = keyof typeof defaults;
export type Shortcuts =
  false | Partial<Record<ShortcutCommand, string | false>>;
type KeyEvent = Pick<
  KeyboardEvent,
  "key" | "isComposing" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey"
> & { code?: string };
const mac = () =>
  typeof navigator !== "undefined" &&
  /^(Mac|iP)/.test(navigator.platform ?? "");
function chord(e: KeyEvent) {
  let key = e.key === " " ? "space" : e.key.toLowerCase();
  // Ctrl+A on a Cyrillic or Arabic layout names the letter of that layout.
  if ((e.ctrlKey || e.metaKey) && /^[^\x00-\x7f]$/.test(key))
    key = /^Key([A-Z])$/.exec(e.code ?? "")?.[1].toLowerCase() ?? key;
  // Layouts differ in which symbols need Shift, so the symbol alone counts.
  const symbol = /^[^\p{L}\p{N}]$/u.test(key);
  return [
    e.ctrlKey && "ctrl",
    e.metaKey && "meta",
    e.altKey && "alt",
    e.shiftKey && !symbol && "shift",
    key,
  ]
    .filter(Boolean)
    .join("+");
}
function parse(value: string) {
  const parts = value
    .toLowerCase()
    .split("+")
    .map((s) => s.trim());
  const key = parts.pop();
  if (
    !key ||
    ["escape", "tab", "enter", "ctrl", "meta", "shift", "mod", "alt"].includes(
      key,
    ) ||
    parts.some((p) => !["ctrl", "meta", "alt", "shift", "mod"].includes(p))
  )
    return [];
  return (parts.includes("mod") ? ["ctrl", "meta"] : [""]).map((mod) =>
    chord({
      key,
      isComposing: false,
      ctrlKey: mod === "ctrl" || parts.includes("ctrl"),
      metaKey: mod === "meta" || parts.includes("meta"),
      altKey: parts.includes("alt"),
      shiftKey: parts.includes("shift"),
    }),
  );
}
export function shortcutMap(options: Shortcuts = {}) {
  const bindings = new Map<string, ShortcutCommand>();
  const hints = new Map<ShortcutCommand, string>();
  if (options) {
    const ids = Object.keys(defaults) as ShortcutCommand[];
    // Explicit assignments take precedence over defaults. Resolve ties in command order.
    for (const custom of [true, false])
      for (const id of ids) {
        if ((options[id] !== undefined) !== custom) continue;
        const value = options[id] ?? defaults[id];
        if (!value) continue;
        const keys = parse(value);
        if (!keys.length || keys.some((k) => bindings.has(k))) continue;
        keys.forEach((k) => bindings.set(k, id));
        hints.set(
          id,
          value.replace(/\s*\+\s*/g, " + ").replace(/mod/i, "⌘ / Ctrl"),
        );
      }
    if (options.trash === undefined && mac()) {
      // The delete key of a Mac keyboard sends Backspace.
      for (const [key, hint] of [
        ["backspace", "⌫"],
        ["meta+backspace", "⌘ + ⌫"],
      ])
        if (!bindings.has(key)) {
          bindings.set(key, "trash");
          hints.set("trash", hint);
        }
    }
    if (options.redo === undefined && !bindings.has("ctrl+y"))
      bindings.set("ctrl+y", "redo");
  }
  return {
    match: (event: KeyEvent) =>
      event.isComposing ? undefined : bindings.get(chord(event)),
    hint: (id: ShortcutCommand) => hints.get(id),
  };
}
const standard = shortcutMap();
export function surfaceShortcut(e: KeyEvent, editing: boolean) {
  if (!editing) return standard.match(e);
}
