import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False on the server and while hydrating its markup, then true. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
