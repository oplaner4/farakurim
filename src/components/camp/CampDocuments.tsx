import { DownloadIcon, FileIcon } from "@/components/ui/icons/media-icons";
import { Tooltip } from "@/components/ui/Tooltip";
import type { CampPage } from "@/content/types/camp";
import { fileType } from "@/lib/shared/czech";

/** "Dokumenty ke stažení" (design/DESIGN.md §29.7, 5): a row per file with what to do with it. */
export function CampDocuments({ documents }: Pick<CampPage, "documents">) {
  return (
    <section
      aria-labelledby="dokumenty"
      className="flex flex-col gap-3 rounded-24 bg-surface p-5 md:rounded-26 md:p-6 lg:rounded-28 lg:p-7"
    >
      <h2 id="dokumenty" className="text-20 font-bold md:text-24 lg:text-28">
        Dokumenty ke stažení
      </h2>
      <ul>
        {documents.map(({ title, note, file }) => (
          <li key={file} className="flex items-center gap-3 border-t border-line py-2.5">
            <span
              aria-hidden="true"
              className="flex size-10 flex-none items-center justify-center rounded-12 bg-magenta-tint text-magenta-ink"
            >
              <FileIcon size={20} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-compact">
              <strong className="text-16">{title}</strong>
              <span className="text-14 text-muted">
                {fileType(file)} · {note}
              </span>
            </span>
            <Tooltip label={`Stáhnout ${fileType(file)}`}>
              <a
                href={file}
                download
                aria-label={`Stáhnout: ${title} (${fileType(file)})`}
                className="flex size-11 items-center justify-center rounded-12 border-thin border-line bg-raised text-blue-ink hover:border-blue"
              >
                <DownloadIcon size={18} />
              </a>
            </Tooltip>
          </li>
        ))}
      </ul>
      <p className="text-14 text-ink-2">
        Při odjezdu nezapomeňte <strong>kopii kartičky zdravotní pojišťovny</strong> a léky předejte zdravotnici.
      </p>
    </section>
  );
}
