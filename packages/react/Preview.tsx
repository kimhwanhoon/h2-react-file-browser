import { FileName } from "./FileName";
import { useState, useRef, useEffect, type ComponentType } from "react";
import { Download, FileWarning, Headphones } from "./icons";
import {
  type Entry,
  type PreviewKind,
  previewKind,
  tooLarge,
} from "@h2-internal/core";
import { useDrive } from "./controller";
import { DownloadLink } from "./DownloadLink";
import { HostBoundary } from "./HostContent";

export interface PreviewProps {
  item: Entry;
  onError: () => void;
}
export type PreviewRenderers = Partial<
  Record<
    /** `other` receives files without a built-in preview, such as docx or zip. */
    PreviewKind | "other",
    ComponentType<PreviewProps>
  >
>;
type Reason =
  "previewFailed" | "previewMissing" | "previewLarge" | "unsupported";
function Fallback({
  item,
  reason,
  retry,
}: {
  item: Entry;
  reason: Reason;
  retry?: () => void;
}) {
  const { t, allowed } = useDrive();
  const source = allowed(item, "download")
    ? (item.downloadUrl ?? item.url)
    : undefined;
  return (
    <div className="paper" role="status">
      <FileWarning />
      <h2>
        <FileName name={item.name} />
      </h2>
      <p>
        {t(reason === "previewFailed" && !source ? "previewError" : reason)}
      </p>
      {retry && item.url && (
        <button
          type="button"
          className="outline"
          onClick={(e) => {
            // The button leaves with the message. Keep the keyboard here.
            e.currentTarget
              .closest<HTMLElement>(".quick-body,.h2fb")
              ?.focus({ preventScroll: true });
            retry();
          }}
        >
          {t("retry")}
        </button>
      )}
      {source && (
        <DownloadLink className="outline" href={source} download={item.name}>
          <Download />
          {t("download")}
        </DownloadLink>
      )}
    </div>
  );
}
function Playback({ item, onError, video }: { video: boolean } & PreviewProps) {
  const { allowed } = useDrive();
  const node = useRef<HTMLMediaElement | null>(null);
  useEffect(() => {
    const el = node.current;
    // Strict Mode and Activity run the cleanup and keep the element.
    if (el && item.url && !el.hasAttribute("src")) el.src = item.url;
    return () => {
      if (el) {
        el.pause();
        el.removeAttribute("src");
        el.load();
      }
    };
  }, []);
  const props = {
    src: item.url,
    controls: true,
    controlsList: allowed(item, "download") ? undefined : "nodownload",
    preload: "metadata",
    onError,
    "aria-label": item.name,
    ref: (el: HTMLMediaElement | null) => {
      node.current = el;
    },
  };
  return video ? (
    <video playsInline {...props} />
  ) : (
    <div className="audio-player">
      <Headphones />
      <strong>
        <FileName name={item.name} />
      </strong>
      <audio {...props} />
    </div>
  );
}

class LimitExceeded extends Error {}
async function readFile(url: string, limit: number, init: RequestInit) {
  const response = await fetch(url, init);
  if (!response.ok || !response.body) throw Error();
  const reader = response.body.getReader();
  const parts: BlobPart[] = [];
  let total = 0;
  try {
    if (Number(response.headers.get("content-length")) > limit)
      throw new LimitExceeded();
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      total += chunk.value.byteLength;
      if (total > limit) throw new LimitExceeded();
      parts.push(chunk.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return new Blob(parts);
}
function DocumentView({
  item,
  pdf,
  retry,
}: {
  item: Entry;
  pdf: boolean;
  retry: () => void;
}) {
  const { t, limits, previewRequest } = useDrive();
  const [value, setValue] = useState(pdf ? undefined : item.body);
  const [reason, setReason] = useState<Reason>();
  useEffect(() => {
    if (!pdf && item.body !== undefined) return;
    const abort = new AbortController();
    let url: string | undefined;
    async function load() {
      if (!item.url) throw Error();
      const data = await readFile(item.url, pdf ? limits.pdf : limits.code, {
        ...previewRequest?.(item),
        signal: abort.signal,
      });
      if (pdf) {
        if (
          navigator.pdfViewerEnabled === false ||
          !(await data.slice(0, 8).text()).startsWith("%PDF-") ||
          !(await data.slice(-1024).text()).includes("%%EOF")
        )
          throw Error();
        if (abort.signal.aborted) return;
        url = URL.createObjectURL(data.slice(0, data.size, "application/pdf"));
        setValue(url);
      } else {
        const source = await data.text();
        if (source.includes("\0")) throw Error();
        if (!abort.signal.aborted) setValue(source);
      }
    }
    load().catch((err) => {
      if (!abort.signal.aborted)
        setReason(
          err instanceof LimitExceeded ? "previewLarge" : "previewFailed",
        );
    });
    return () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [item.url, item.body, pdf]);
  if (reason)
    return (
      <Fallback
        item={item}
        reason={reason}
        retry={reason === "previewFailed" ? retry : undefined}
      />
    );
  if (value === undefined)
    return <small role="status">{t("previewLoading")}</small>;
  if (pdf)
    return (
      <object
        aria-label={item.name}
        data={value}
        type="application/pdf"
        onError={() => setReason("previewFailed")}
      >
        <Fallback item={item} reason="previewFailed" />
      </object>
    );
  return (
    <div className="paper code-view">
      <pre tabIndex={0} aria-label={item.name}>
        <code>{value}</code>
      </pre>
    </div>
  );
}

interface ContentProps {
  item: Entry;
  onImage?: (img: HTMLImageElement) => void;
  expand?: () => void;
}
export function Preview(props: ContentProps) {
  const { url, body } = props.item;
  const [source, setSource] = useState({ url, body, revision: 0 });
  const renew = () => setSource({ url, body, revision: source.revision + 1 });
  if (source.url !== url || source.body !== body) renew();
  return <PreviewContent key={source.revision} {...props} retry={renew} />;
}
function PreviewContent({
  item,
  onImage,
  expand,
  retry,
}: ContentProps & { retry: () => void }) {
  const { renderers, limits, t } = useDrive();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const kind = previewKind(item);
  const Custom = renderers?.[kind ?? "other"];
  if (!kind && !Custom) return <Fallback item={item} reason="unsupported" />;
  if (kind && tooLarge(item, kind, limits))
    return <Fallback item={item} reason="previewLarge" />;
  const fallback = (
    <Fallback item={item} reason="previewFailed" retry={retry} />
  );
  const onError = () => setFailed(true);
  if (failed) return fallback;
  if (Custom)
    return (
      <HostBoundary fallback={fallback}>
        <Custom item={item} onError={onError} />
      </HostBoundary>
    );
  if (!item.url && !(kind === "code" && item.body !== undefined))
    return <Fallback item={item} reason="previewMissing" />;
  if (kind === "image")
    return (
      <>
        <img
          // A cached or server-rendered image can be ready before onLoad.
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setLoaded(true);
          }}
          alt={item.name}
          src={item.url}
          data-loading={!loaded || undefined}
          onClick={expand}
          onError={onError}
          onLoad={(e) => {
            setLoaded(true);
            onImage?.(e.currentTarget);
          }}
        />
        {!loaded && (
          <small role="status" className="image-loading">
            {t("previewLoading")}
          </small>
        )}
      </>
    );
  if (kind === "video" || kind === "audio")
    return <Playback item={item} video={kind === "video"} onError={onError} />;
  return <DocumentView item={item} pdf={kind === "pdf"} retry={retry} />;
}
