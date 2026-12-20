import type { CouncilMeeting, ParishCouncil } from "@/content/types/parish";
import data from "@/content/parish-council.json";
import { parishCouncilFileSchema } from "@/lib/parish/schema";
import { parseOrThrow } from "@/lib/shared/parse";

// Pastorační rada farnosti (PRF), src/content/parish-council.json: from the old site's pages
// /pastoracni_rada/clenove and /pastoracni_rada/zapisy, the reports as the council wrote them. ERF in the reports is
// the parish's economic council (ekonomická rada farnosti). Checked on import, so a broken file fails the build naming
// the field.

const parsed = parseOrThrow(parishCouncilFileSchema, data, "src/content/parish-council.json");

export const parishCouncil: ParishCouncil = parsed.council;

/** The meeting reports, newest first. */
export const councilMeetings: CouncilMeeting[] = parsed.meetings;
