"use client";

import { cva } from "class-variance-authority";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ExternalLinkIcon } from "@/components/ui/icons/navigation-icons";
import type { CampRegistration } from "@/content/types/camp";
import { links } from "@/content/site";
import { useNow } from "@/hooks/use-now";
import { occupancy, registrationState, type RegistrationState } from "@/lib/camp/page";
import { atClockTime, formatNumericDate } from "@/lib/shared/czech";

const pill = cva("inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-13 font-bold", {
  variants: {
    state: {
      soon: "bg-line text-ink-2",
      open: "bg-green-tint text-green-ink",
      last: "bg-orange-tint-alt text-orange-ink-deep",
      full: "bg-blue-tint-alt text-blue-ink",
      closed: "bg-line text-ink-2",
    },
  },
});

const dots: Partial<Record<RegistrationState, string>> = {
  open: "bg-green",
  last: "bg-orange",
  full: "bg-blue",
};

type Texts = { pill: string; title: string; text: ReactNode };

/** The texts of each state (the states board `komponenty/tabor-prihlasky`). */
function panelTexts({ opens, opensAt, closes }: CampRegistration, state: RegistrationState): Texts {
  const deadline = <strong>{formatNumericDate(closes)}</strong>;
  switch (state) {
    case "soon":
      return {
        pill: `Přihlášky od ${formatNumericDate(opens)}`,
        title: "Přihlášky spustíme brzy",
        text: (
          <>
            Online přihlášku zveřejníme{" "}
            <strong>
              {formatNumericDate(opens)}
              {opensAt && ` ${atClockTime(opensAt)}`}
            </strong>{" "}
            tady a v aktualitách. Termín a místo už najdete níže.
          </>
        ),
      };
    case "open":
      return {
        pill: "Přihlášky otevřeny",
        title: "Přihlaste dítě na tábor",
        text: <>Přihláška je online formulář, vyplnění zabere asi 10 minut. Uzávěrka: {deadline}.</>,
      };
    case "last":
      return {
        pill: "Poslední volná místa",
        title: "Zbývá posledních pár míst",
        text: <>Neváhejte – přihlášky přijímáme do naplnění kapacity, nejpozději do {deadline}.</>,
      };
    case "full":
      return {
        pill: "Obsazeno · přihlášky náhradníků",
        title: "Tábor je plně obsazený",
        text: (
          <>
            Kapacita je naplněná. Dítě můžete přihlásit <strong>jako náhradníka</strong> – ozveme se, jakmile se místo
            uvolní.
          </>
        ),
      };
    case "closed":
      return {
        pill: "Přihlášky ukončeny",
        title: "Přihlašování skončilo",
        text: (
          <>
            Přihlášky jsme uzavřeli {deadline}. Přihlášené rodiny najdou vše potřebné níže – platbu, dokumenty a co s
            sebou.
          </>
        ),
      };
  }
}

function FreePlaces({ free, capacity, last }: { free: number; capacity: number; last: boolean }) {
  const taken = occupancy(free, capacity);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-2 text-15">
        <span className="text-ink-2">Volná místa</span>
        <strong className={last ? "text-orange-ink-deep" : "text-magenta-ink"}>
          {free} z {capacity}
        </strong>
      </div>
      <div
        role="meter"
        aria-label="Obsazenost tábora"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={taken}
        aria-valuetext={`${taken} %, volná místa: ${free} z ${capacity}`}
        className="h-2.5 overflow-hidden rounded-full bg-raised"
      >
        <span
          className={`block h-full rounded-full ${last ? "bg-orange" : "bg-magenta"}`}
          style={{ width: `${taken}%` }}
        />
      </div>
    </div>
  );
}

function FormButton({ href, label, outline }: { href: string; label: string; outline?: boolean }) {
  return (
    <>
      <ButtonLink
        href={href}
        variant={outline ? "outline-magenta" : "magenta"}
        aria-label={`${label} – online formulář (otevře se v novém okně)`}
      >
        {label}
        <ExternalLinkIcon size={18} />
      </ButtonLink>
      <p className="text-14 text-muted">Formulář běží na Google Forms. Po odeslání vám přijde potvrzení e-mailem.</p>
    </>
  );
}

type Props = { registration: CampRegistration; capacity: number; renderedAt: number; className?: string };

/**
 * "Přihláška" on the camp's page (design/DESIGN.md §29.7, 2): the state's pill, heading and text, the free places,
 * the button to the online form and, in every state, the link to the terms the parents agree to. The state follows
 * the visitor's date and the count in the content.
 */
export function RegistrationPanel({ registration, capacity, renderedAt, className }: Props) {
  const state = registrationState(registration, useNow(renderedAt));
  const texts = panelTexts(registration, state);
  const { form, waitingListForm = form, freePlaces } = registration;
  const open = state === "open" || state === "last";
  return (
    <section aria-labelledby="prihlaska" className={panel({ className })}>
      <span aria-hidden="true" className="absolute top-0 right-0 size-18 bg-magenta shard-tr" />
      <span className={pill({ state })}>
        {dots[state] && <span aria-hidden="true" className={`size-2 rounded-full ${dots[state]}`} />}
        {texts.pill}
      </span>
      <h2 id="prihlaska" className="text-24 leading-heading font-bold md:text-28 lg:text-32">
        {texts.title}
      </h2>
      <p className="text-16 text-ink-2">{texts.text}</p>
      {open && freePlaces !== undefined && <FreePlaces free={freePlaces} capacity={capacity} last={state === "last"} />}
      {open && form && <FormButton href={form} label="Přihlásit dítě" />}
      {state === "full" && waitingListForm && (
        <FormButton href={waitingListForm} label="Přihlásit náhradníka" outline />
      )}
      <p className="text-14 text-ink-2">
        Součástí přihlášky jsou{" "}
        <a href={links.campTerms} className="font-bold">
          podmínky účasti
        </a>
        : storno, mobilní telefony a souhlasy rodičů.
      </p>
    </section>
  );
}

const panel = cva(
  "relative flex flex-col gap-3.5 overflow-hidden rounded-24 bg-magenta-tint p-5 md:rounded-26 md:p-6 lg:rounded-28 lg:p-7",
);
