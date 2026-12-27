"use client";

import { useEffect, useState } from "react";

const RESET_MS = 3000;

/**
 * Copies a text with the Clipboard API. `copied` is true for a moment after it worked; `changed` stays true from the
 * first copy, so a button fades its label only when it changes, never on the first render.
 */
export function useCopyText(text: string) {
  const [copied, setCopied] = useState(false);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), RESET_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setChanged(true);
    } catch {
      setCopied(false);
    }
  }

  return { copied, changed, copy };
}
