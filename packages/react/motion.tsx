import { FileBrowser } from "./FileBrowser";
import type { FileBrowserProps } from "./controller";

/** `FileBrowser` with a `motion` switch. Both animate by default. */
export function MotionFileBrowser({
  motion = true,
  ...props
}: Omit<FileBrowserProps, "motionEffect"> & { motion?: boolean }) {
  return <FileBrowser {...props} motionEffect={motion ? undefined : null} />;
}
