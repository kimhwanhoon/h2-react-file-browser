export interface Transfer {
  sourcePanel: string;
  targetPanel: string;
  targetId: string;
  ids: readonly string[];
}
export interface DropTarget {
  id: string;
  label: string;
  canDrop?: (transfer: Transfer) => boolean;
  onDrop: (transfer: Transfer) => void;
}
export interface Transfers {
  panelId: string;
  channel: ReturnType<typeof createDropChannel>;
  targets?: readonly DropTarget[];
}
interface Session {
  sourcePanel: string;
  ids: readonly string[];
  trigger?: HTMLElement;
}

// The app shares this object only between panels that may exchange IDs.
export function createDropChannel() {
  let active: Session | undefined;
  const listeners = new Set<() => void>();
  const bars = new Set<HTMLElement>();
  function update(next?: Session) {
    active = next;
    for (const notify of listeners) notify();
  }
  function cancel() {
    const trigger = active?.trigger;
    if (active) update();
    trigger?.focus({ preventScroll: true });
  }
  return {
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    snapshot: () => active,
    register(bar: HTMLElement) {
      bars.add(bar);
      return () => {
        bars.delete(bar);
      };
    },
    begin(sourcePanel: string, ids: readonly string[], trigger?: HTMLElement) {
      const session = { sourcePanel, ids: Object.freeze([...ids]), trigger };
      update(session);
      if (trigger)
        requestAnimationFrame(() => {
          if (active !== session) return;
          for (const bar of bars) {
            const first = bar.querySelector<HTMLButtonElement>(
              '[data-drop="valid"]',
            );
            if (first) {
              first.focus();
              return;
            }
          }
        });
    },
    cancel,
    finish(source: string) {
      if (active?.sourcePanel === source) cancel();
    },
  };
}
