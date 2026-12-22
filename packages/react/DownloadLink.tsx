import type { AnchorHTMLAttributes } from "react";

/** Browsers ignore `download` on another origin and would leave the host app. */
export function DownloadLink({
  href,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  let external = false;
  try {
    external =
      typeof location !== "undefined" &&
      new URL(href, document.baseURI).origin !== location.origin &&
      !/^(?:blob|data):/i.test(href);
  } catch {
    /* The browser handles an invalid address. */
  }
  return (
    <a
      {...props}
      href={href}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
    />
  );
}
