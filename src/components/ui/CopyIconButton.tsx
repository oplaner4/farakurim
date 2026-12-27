"use client";

import { useCopyText } from "@/hooks/use-copy-text";
import { CheckIcon, CopyIcon } from "./icons/status-icons";
import { Tooltip } from "./Tooltip";

/**
 * A 44 px icon-only button that copies `text` (design/DESIGN.md §29.7, Platba); `what` names it for screen readers
 * ("Číslo účtu"). The icon turns into a tick for a moment and "Zkopírováno" is announced.
 */
export function CopyIconButton({ text, what }: { text: string; what: string }) {
  const { copied, changed, copy } = useCopyText(text);
  return (
    <Tooltip label="Kopírovat">
      {/* Needs JS: hidden by the page's <noscript> style. */}
      <button
        type="button"
        onClick={copy}
        data-js-only
        aria-label={`Kopírovat: ${what}`}
        className="flex size-11 cursor-pointer items-center justify-center rounded-12 bg-raised text-blue-ink hover:bg-blue-tint-alt"
      >
        <span key={String(copied)} className={changed ? "motion-safe:animate-fade-in" : undefined}>
          {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
        </span>
      </button>
      <span aria-live="polite" className="sr-only">
        {copied && "Zkopírováno"}
      </span>
    </Tooltip>
  );
}
