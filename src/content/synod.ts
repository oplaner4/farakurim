import type { SynodFile } from "@/content/types/parish";
import { UPLOADS_PATH } from "@/lib/shared/uploads";

// Synoda 2021–2023: the parish's files of the page (its texts and the dioceses' syntheses stay in the page).

const UPLOADS = `${UPLOADS_PATH}synoda`;

export const synodFiles: SynodFile[] = [
  { label: "Leták", href: `${UPLOADS}/synoda-letak.pdf` },
  { label: "Deset tématických okruhů", href: `${UPLOADS}/synoda-deset-tematickych-okruhu.pdf` },
];
