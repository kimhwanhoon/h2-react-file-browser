import type { Layout } from "./controller";

export const viewPresets = {
  gallery: { view: "grid", thumbnail: 260 },
  workspace: { view: "list", thumbnail: 184 },
  columns: { view: "columns", thumbnail: 204 },
} as const satisfies Record<string, { view: Layout; thumbnail: number }>;

export type ViewPreset = keyof typeof viewPresets;
