import type { RefObject } from "react";
import type { Layout } from "./controller";

export interface MotionEffectProps {
  container: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  surface: "library" | "preview" | "organize";
  location: string;
  parent?: string;
  layout: Layout;
  activeId?: string;
  rtl: boolean;
}
