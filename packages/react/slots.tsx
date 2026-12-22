import type { ComponentType, ReactNode } from "react";
import { asHeadlessBrowser, type HeadlessFileBrowser } from "./browserState";
import { useDrive } from "./controller";
import type { StatusKind } from "./StatusView";
import { HostBoundary } from "./HostContent";

export interface FileBrowserSlotProps extends HeadlessFileBrowser {
  readonly defaultContent: ReactNode;
  readonly statusKind?: StatusKind;
}

export type FileBrowserSlots = Partial<
  Record<
    "header" | "toolbar" | "sidebar" | "status",
    ComponentType<FileBrowserSlotProps>
  >
>;

export function SurfaceSlot({
  name,
  statusKind,
  children,
}: {
  name: keyof FileBrowserSlots;
  statusKind?: StatusKind;
  children: ReactNode;
}) {
  const drive = useDrive();
  const Slot = drive.slots?.[name];
  if (!Slot) return <>{children}</>;
  return (
    <HostBoundary fallback={children} reset={Slot}>
      <Slot
        {...asHeadlessBrowser(drive)}
        defaultContent={children}
        statusKind={statusKind}
      />
    </HostBoundary>
  );
}
