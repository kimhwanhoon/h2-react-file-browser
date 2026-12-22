import { useEffect, useState, useRef } from "react";
import { useDrive } from "./controller";

// A host can return a localized validation message. Never expose a raw rejection.
export type IntentResult = void | string | Promise<void | string>;
export function useIntent(failure: string) {
  const { notify } = useDrive();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const mounted = useRef(false);
  const origin = useRef<Element | null>(null);
  const surface = useRef<HTMLElement | null>(null);
  // The control is disabled while the host answers and loses the focus.
  useEffect(() => {
    const from = origin.current;
    if (pending || !from) return;
    origin.current = null;
    const active = document.activeElement;
    if (active !== document.body && active !== surface.current) return;
    if (from instanceof HTMLElement) from.focus({ preventScroll: true });
    // A removed member takes its button along.
    if (document.activeElement === document.body)
      surface.current?.focus({ preventScroll: true });
  }, [pending]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function report(text: string) {
    // The dialog can close before the host answers.
    if (mounted.current) setMessage(text);
    else notify(text);
  }
  async function submit(action: () => IntentResult, done?: () => void) {
    if (lock.current) return;
    lock.current = true;
    origin.current = document.activeElement;
    surface.current = origin.current?.closest("dialog") ?? null;
    setPending(true);
    setMessage("");
    try {
      const result = await action();
      if (result) report(result);
      else if (mounted.current) done?.();
    } catch {
      report(failure);
    } finally {
      lock.current = false;
      if (mounted.current) setPending(false);
    }
  }
  return { pending, message, submit };
}
