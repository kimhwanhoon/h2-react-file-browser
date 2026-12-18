import { useState, useRef } from "react";

// A host can return a localized validation message. Never expose a raw rejection.
export type IntentResult = void | string | Promise<void | string>;
export function useIntent(failure: string) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  async function submit(action: () => IntentResult, done?: () => void) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setMessage("");
    try {
      const result = await action();
      if (result) setMessage(result);
      else done?.();
    } catch {
      setMessage(failure);
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return { pending, message, submit };
}
