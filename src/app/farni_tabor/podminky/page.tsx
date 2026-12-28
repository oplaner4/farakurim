import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CampPageHeading } from "@/components/camp/CampPageHeading";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { parish } from "@/content/loaders/parish";
import { links } from "@/content/site";

const lead =
  "Co rodiče potvrzují odesláním přihlášky na farní tábor: storno podmínky, pravidla pro mobilní telefony a souhlasy se zdravotními a osobními údaji.";

export const metadata: Metadata = {
  title: "Podmínky účasti na táboře",
  alternates: { canonical: links.campTerms },
  description: lead,
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex max-w-170 flex-col gap-4">
      <SectionHeading id={id} title={title} color="magenta" small />
      <div className="rich-text text-15 text-ink-2">{children}</div>
    </section>
  );
}

function Subheading({ children }: { children: ReactNode }) {
  return <h4 className="pt-1 text-17 font-bold text-ink">{children}</h4>;
}

/** The points the text refers to by their letter ("bod e", "bodem f)"), so each keeps it in its text. */
function Lettered({ items }: { items: string[] }) {
  return (
    <div role="list" className="flex flex-col gap-1 pl-6">
      {items.map((item) => (
        <p key={item} role="listitem">
          {item}
        </p>
      ))}
    </div>
  );
}

/**
 * Tábor – Podmínky účasti (no mockup): what the parents agree to by sending the online registration, worded as in
 * the parish's document. The Google form and the registration panel link here; the sections' ids are link targets.
 */
export default function CampTermsPage() {
  return (
    <PageShell currentHref={links.campTerms}>
      <CampPageHeading page="Podmínky účasti" intro={lead} />
      <p className="text-15 text-ink-2">
        Platné od <strong>1. 1. 2027</strong>
      </p>

      <Section id="storno" title="Souhlas rodičů se storno podmínkami">
        <p>
          Přihláška se stává závaznou zaplacením. Pokud do konce května nebude tábor zaplacen, bude vaše místo nabídnuto
          náhradníkům (výjimky jen po osobní domluvě).
        </p>
        <ul>
          <li>Odhlášení do 14 dnů před začátkem tábora: 50 % z ceny.</li>
          <li>Odhlášení méně než 14 dnů před začátkem tábora: 80 % z ceny.</li>
          <li>Při neohlášené neúčasti: 100 % z ceny tábora.</li>
        </ul>
      </Section>

      <Section id="mobilni-telefony" title="Souhlas rodičů s nakládáním s mobilními telefony">
        <p>
          Rodičům se <strong>ne</strong>doporučuje dávat dítěti s sebou na tábor mobilní telefon. Pokud se rozhodnete
          dát dětem mobilní telefon, souhlasíte s tím, že jej uschováme u vedoucího. Neustálá manipulace s mobilem
          narušuje program a celkovou atmosféru tábora. V případě nutného kontaktu dítěte volejte hlavního vedoucího
          nebo vedoucího pro komunikaci s rodiči.
        </p>
      </Section>

      <Section
        id="zdravotni-stav"
        title="Souhlas rodičů s poskytováním informací o zdravotním stavu dítěte vedoucímu/zdravotníkovi akce"
      >
        <p>
          V době konání farního tábora souhlasím s poskytováním informací o zdravotním stavu mého nezletilého dítěte
          uvedeného v přihlášce ve smyslu ustanovení §31 zákona č.372/2011Sb., o zdravotních službách, ve znění
          pozdějších předpisů, a to příslušnému zdravotníkovi farního tábora, nebo jím pověřené osobě.
        </p>
        <p>
          Zároveň souhlasím s přítomností výše uvedeného zdravotníka, či jím pověřené osoby (v zájmu respektování
          pohlaví dítěte), jako doprovodu u případného lékařského vyšetření či ošetření mého dítěte. Také souhlasím s
          předáním dítěte po jeho vyšetření či ošetření zdravotníkovi tábora, nebo jím pověřené osobě (např. vedoucímu
          aj.).
        </p>
      </Section>

      <Section id="osobni-udaje" title="Poučení k přihlášce neplnoletého účastníka">
        <h3 className="text-19 font-bold text-ink md:text-20 lg:text-22">I. Nakládání s osobními údaji</h3>

        <Subheading>Správce osobních údajů</Subheading>
        <p>
          Správcem osobních údajů účastníka akce je {parish.name}, sídlem v Kuřimi, IČO {parish.ico} (dále jen farnost)
        </p>

        <Subheading>Účel a rozsah zpracování osobních údajů</Subheading>
        <p>
          Osobní údaje jsou zpracovány v souladu s Nařízením Evropského parlamentu a Rady 2016/679 (tzv. GDPR, dále jen
          Nařízení) a zákonem č. 110/2019 Sb., o zpracování osobních údajů, ve znění pozdějších předpisů (dále jen
          Zákon). Farnost osobní údaje zpracovává v rozsahu nezbytném pro pořádání akce v rámci výkonu oprávněné jeho
          činnosti, a to konkrétně pro následující účel:
        </p>
        <ol>
          <li>evidence účastníků akcí pořádaných farností,</li>
          <li>dokumentace a propagace své činnosti,</li>
          <li>
            kontaktování účastníka a jeho zákonných zástupců při zajištění činností v souvislosti s pořádáním akce a
            účasti osob na ní,
          </li>
          <li>
            poskytnutí údajů požadovaných po farnosti orgány veřejné správy při čerpání finančních prostředků z jejich
            rozpočtů nebo při plnění povinností vyplývajících z právních předpisů,
          </li>
          <li>zaslání pozvánky na další farní tábor.</li>
        </ol>
        <p>Farnost zpracovává o každém účastníkovi akce tyto osobní údaje:</p>
        <Lettered
          items={[
            "a) identifikační údaje – jméno, příjmení, datum narození, údaj o pohlaví, trvalé bydliště, fotografie;",
            "b) kontaktní údaje – kontaktní adresa, telefon, e-mail a další obdobné údaje;",
            "c) běžné podobizny, obrazové snímky, obrazové a zvukové záznamy (tedy fotografie a videa), vznikající při dokumentaci činnosti na akci pro vnitřní potřeby farnosti;",
            "d) údaje o zákonných zástupcích – jméno, příjmení, titul, kontaktní adresa, telefon, e-mail, a podobné údaje;",
            "e) údaje o zdravotním stavu, další údaje související s akcí – plavecké, tělesné a jiné schopnosti a dovednosti, zdravotní pojišťovna, škola a podobné údaje.",
          ]}
        />
        <p>Farnost zpracovává o účastnících akce na základě souhlasu zákonného zástupce i tyto údaje:</p>
        <Lettered
          items={[
            "f) další podobizny, obrazové snímky, obrazové a zvukové záznamy (tedy fotografie a videa), sloužící k dokumentaci činnosti a propagaci akce nad rámec vnitřní potřeby farnosti.",
          ]}
        />
        <p>
          Farnost zpracovává i údaje o zdravotním stavu (bod e), které Nařízení označuje jako „citlivé údaje“. Jedná se
          o údaje nezbytné pro posouzení zdravotního stavu účastníka pro účast na akci, slouží k preventivní ochraně
          zdraví účastníka a též jako informace pro ošetřujícího lékaře. Citlivé údaje mají k dispozici pouze vedoucí
          přímo se podílející na akci a jsou zpracovávány výhradně po dobu akce. Pro zpracování citlivých údajů
          potřebuje farnost výslovný souhlas, tento souhlas může být kdykoliv odvolán.
        </p>
        <p>
          Výše uvedené osobní údaje účastníka akce jsou zpracovávány na základě souhlasu a také z jiných právních titulů
          - zejména na základě právní povinnosti (vést účetnictví apod.).
        </p>

        <Subheading>Podmínky zpracování, informace o zpracovávání a práva subjektu údajů</Subheading>
        <p>
          Zákonný zástupce je povinen o účastníkovi poskytnout úplné a pravdivé údaje identifikační a kontaktní,
          relevantní údaje o zdravotním stavu a identifikační a kontaktní údaje o alespoň jednom zákonném zástupci.
          Poskytnutí těchto údajů je nezbytné pro činnost farnosti ve vztahu k účastníkovi po dobu přípravy a realizace
          akce. V případě neposkytnutí těchto údajů účastník nemůže být na akci přijat. Poskytnutí ostatních osobních
          údajů je dobrovolné. Souhlas s bodem f) je možné odvolat pro konkrétní záznam či obecně aniž by to byl důvod k
          neúčasti na akci.
        </p>
        <p>
          Na základě písemné žádosti je farnost povinna poskytnout účastníkovi (případně za něj jeho zákonnému zástupci)
          informace o osobních údajích o něm zpracovávaných, a to jednou za kalendářní rok bezplatně, jinak kdykoli za
          přiměřenou úhradu.
        </p>
        <p>
          Pokud se zákonný zástupce domnívá, že farnost provádí zpracování osobních údajů v rozporu s ochranou
          soukromého a osobního života nebo v rozporu s Nařízením, zejména jsou-li osobní údaje nepřesné s ohledem na
          účel jejich zpracování, může: (i) požádat farnost o vysvětlení; (ii) požádat, aby farnost odstranila takto
          vzniklý stav; (iii) obrátit se s podnětem na Úřad pro ochranu osobních údajů; (iv) požadovat opravu osobních
          údajů v souladu s Nařízením.
        </p>
        <p>
          Účastník resp. zákonný zástupce má právo na přenositelnost těchto údajů a na právo na výmaz těchto údajů v
          souladu s Nařízením. Dále má právo dostat odpověď na svou žádost bez zbytečného odkladu, v každém případě do
          jednoho měsíce od obdržení žádosti farností.
        </p>

        <Subheading>Doba zpracovávání osobních údajů</Subheading>
        <p>
          Osobní údaje jsou zpracovávány po dobu přípravy a trvání akce. Podáním přihlášky uděluje zákonný zástupce
          účastníka farnosti souhlas se zpracováním vybraných údajů i po skončení akce a uplynutí dalších zákonných
          důvodů, a to v rozsahu bodů a) až d) výše po dobu, po kterou budou tyto údaje relevantní ve vztahu k níže
          vymezeným účelům, nejdéle však do konce srpna roku, ve kterém se akce koná. Správci budou zpracovávat tyto
          osobní údaje za účelem ochrany oprávněných zájmů farnosti.
        </p>
        <p>
          E-mail zákonného zástupce farnost uchovává déle, aby mu mohla poslat pozvánku na další farní tábor, nejdéle
          však do konce srpna následujícího roku. Zasílání pozvánek je možné odmítnout už v přihlášce nebo kdykoliv
          později odpovědí na e-mail, farnost pak adresu k tomuto účelu dále nepoužije.
        </p>
        <p>
          Zveřejněné fotografie a videa (bod f) zůstávají zveřejněny i po této době, dokud zákonný zástupce nebo
          účastník souhlas neodvolá.
        </p>
        <p>
          I v případě, že zákonný zástupce odvolá souhlas se zpracováním osobních údajů po skončení akce, některé údaje
          jsou farností zpracovávány i po skončení akce na základě právních povinností, a to po dobu, která je stanovena
          právními předpisy.
        </p>

        <h3 className="pt-2 text-19 font-bold text-ink md:text-20 lg:text-22">II. Prohlášení a souhlas</h3>
        <p>
          Vyplněním a podáním této přihlášky dává zákonný zástupce farnosti souhlas se zpracováváním osobních údajů
          účastníka v souladu s Nařízením.
        </p>
        <p>Zákonný zástupce:</p>
        <ul>
          <li>
            souhlasí s výše uvedeným způsobem zpracování osobních údajů účastníka a jeho zákonných zástupců po dobu
            přípravy a realizace akce,
          </li>
          <li>výslovně souhlasí se zpracováním osobních údajů o zdravotním stavu účastníka,</li>
          <li>
            souhlasí v rámci běžné dokumentace činnosti na akci pro vnitřní potřeby farnosti s pořizováním a použitím
            fotografií a audiovizuálních materiálů zachycujících účastníka jednotlivě, případně ve skupině s dalšími
            osobami,
          </li>
          <li>se zavazuje poskytovat včas úplné, přesné a pravdivé údaje potřebné pro činnost účastníka na akci,</li>
          <li>
            prohlašuje, že se seznámil se svými právy a právy účastníka v souvislosti se zpracováváním osobních údajů,
            včetně práva na odvolání souhlasu ke zpracování osobních údajů.
          </li>
        </ul>
        <p>Zákonný zástupce navíc:</p>
        <p>
          Souhlasí s výše uvedeným způsobem zpracování osobních údajů účastníka a jeho zákonných zástupců i po skončení
          akce.
        </p>
        <p>
          Pokud to v přihlášce zvolí, souhlasí také s pořizováním a použitím fotografií a audiovizuálních materiálů
          zachycujících účastníka pro účel propagace činnosti a akce také na veřejně dostupných nástěnkách, webových
          stránkách organizace a obdobných místech. Tento souhlas je dobrovolný a jeho neudělení není důvodem k neúčasti
          na akci.
        </p>
      </Section>
    </PageShell>
  );
}
