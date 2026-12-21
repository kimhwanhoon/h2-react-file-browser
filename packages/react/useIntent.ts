import { useEffect, useState, useRef } from "react";

// A host can return a localized validation message. Never expose a raw rejection.
export type IntentResult = void | string | Promise<void | string>;
export function useIntent(failure: string) {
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
  async function submit(action: () => IntentResult, done?: () => void) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setMessage("");
    try {
      const result = await action();
      if (!mounted.current) return;
      if (result) setMessage(result);
      else done?.();
    } catch {
      if (mounted.current) setMessage(failure);
    } finally {
      lock.current = false;
      if (mounted.current) setPending(false);
    }
  }
  return { pending, message, submit };
}
