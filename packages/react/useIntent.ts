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
