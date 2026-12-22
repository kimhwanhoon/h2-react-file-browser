const reported = new Set<string>();
/** Run a host function. An error is logged once and must not unmount the app. */
export function attempt<T>(run: () => T): T | undefined {
  try {
    return run();
  } catch (error) {
    const key = String(error);
    if (!reported.has(key) && reported.size < 100) {
      reported.add(key);
      console.error("H2 React File Browser: a host callback failed.", error);
    }
    return undefined;
  }
}
