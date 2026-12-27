import { ArrowLink } from "@/components/ui/ArrowLink";
import { DownloadIcon } from "@/components/ui/icons/media-icons";
import { CheckIcon } from "@/components/ui/icons/status-icons";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CampPage } from "@/content/types/camp";

/** "Co s sebou" (design/DESIGN.md §29.7, 7): the checklist groups, 1 / 3 / 3 columns, and the list to print. */
export function CampPacking({ packing }: Pick<CampPage, "packing">) {
  return (
    <section aria-labelledby="co-s-sebou" className="flex flex-col gap-3.5">
      <SectionHeading id="co-s-sebou" title="Co s sebou" color="orange" small />
      <p className="text-16 text-ink-2">{packing.electronics}</p>
      <div className="grid items-start gap-2.5 md:grid-cols-3">
        {packing.groups.map(({ title, items }) => (
          <div key={title} className="flex flex-col gap-2 rounded-18 bg-surface p-4">
            <h3 className="text-17 font-bold">{title}</h3>
            <ul className="flex flex-col gap-1.5">
              {items.map((item) => (
                <li key={item} className="flex gap-2 text-15 text-ink-2">
                  <CheckIcon size={16} className="mt-1 flex-none text-green-ink" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {packing.list && (
        <ArrowLink
          href={packing.list}
          download
          icon={DownloadIcon}
          iconAt="start"
          gap="wide"
          size="small"
          className="self-start"
        >
          Seznam k vytištění (PDF)
        </ArrowLink>
      )}
    </section>
  );
}
