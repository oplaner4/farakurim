import type { SupportProject } from "@/content/types/support";

/** The smallest bar width, so a project with a few hundred Kč still shows a sliver (§22.1). */
export const MIN_PROGRESS = 0.015;

export type Progress = {
  /** Gifts plus grants. */
  raised: number;
  /** `raised / budget`, at most 1. */
  ratio: number;
  /** The bar width, at least `MIN_PROGRESS`. */
  bar: number;
};

/** How far a project is: gifts and grants against its budget (§22.1). */
export function projectProgress({ budget, gifts, grants }: Pick<SupportProject, "budget" | "gifts" | "grants">) {
  const raised = gifts + grants;
  const ratio = budget > 0 ? Math.min(1, raised / budget) : 0;
  return { raised, ratio, bar: Math.max(MIN_PROGRESS, ratio) } satisfies Progress;
}
