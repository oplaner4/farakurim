import { clsx } from "clsx";
import type { ReactNode } from "react";
import { ChevronDownIcon } from "./icons/navigation-icons";

type Props = {
  /** The bold label of the `<summary>`: "Celý medailonek", "O autorovi". */
  summary: string;
  /** The box: `border-t border-line`, `rounded-14 bg-raised px-4`. */
  className?: string;
  /** The summary's colour and height: `min-h-11 text-blue-ink`, `min-h-12 text-orange-ink-deep`. */
  summaryClassName: string;
  children: ReactNode;
};

/** A collapsed `<details>` with a bold label and a chevron that turns when it opens (DESIGN.md §30.2). */
export function Disclosure({ summary, className, summaryClassName, children }: Props) {
  return (
    <details className={clsx("group", className)}>
      <summary
        className={clsx(
          "flex cursor-pointer list-none items-center justify-between gap-2 text-15 font-bold",
          summaryClassName,
        )}
      >
        {summary}
        <ChevronDownIcon size={18} className="flex-none group-open:rotate-180 motion-safe:transition-transform" />
      </summary>
      {children}
    </details>
  );
}
