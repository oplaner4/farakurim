"use client";

import type { CampRegistration } from "@/content/types/camp";
import { useNow } from "@/hooks/use-now";
import { registrationState, registrationSummary } from "@/lib/camp/page";

/** The state of the registration in a few words, on O táboru (design/DESIGN.md §29.2): "otevřeny do 31. 5. 2027". */
export function RegistrationSummary(props: { registration: CampRegistration; renderedAt: number }) {
  const now = useNow(props.renderedAt);
  return registrationSummary(props.registration, registrationState(props.registration, now));
}
