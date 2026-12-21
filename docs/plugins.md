# Experimental file browser plugins

`experimentalPlugins` is a React prop on one file browser. A plugin contributes toolbar and item menu actions through the same typed context as an app-provided action. The prototype is intended for integration feedback before the v2 API review.

```tsx
const sharing = {
  id: "workspace",
  itemMenu: ({ entries }) =>
    entries.length ? [{
      id: "send",
      label: "Send to workspace",
      onSelect: ({ ids }) => sendToWorkspace(ids),
    }] : [],
} satisfies ExperimentalFileBrowserPlugin;
```

- Supply plugins in display order. App-supplied custom actions come first, followed by plugin contributions in array order. Each plugin controls the order of its returned actions.
- Use letters, digits, underscores or hyphens in plugin and action IDs, starting with a letter or digit. The first instance of a duplicate ID wins. An item menu allowlist can reorder contributions with keys such as `plugin:workspace:send`.
- Registration and callbacks are local to the panel that receives the prop. Action factories should be pure and may return no actions. Plugin actions use the existing custom-action edit gate. The host still validates operations made through its callbacks.
- The prototype covers action contributions. It has no install hooks, cross-panel registry, data ownership or component injection. Use slots for replacement UI and props for file and transport state.

Existing `toolbar.actions`, `itemMenu.actions` and `custom:id` allowlist keys retain their behavior. The experimental registration prop and plugin key format may change before stabilization.
