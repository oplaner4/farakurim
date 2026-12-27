import { CopyIconButton } from "@/components/ui/CopyIconButton";
import { QrCode } from "@/components/ui/QrCode";
import type { CampPage } from "@/content/types/camp";
import { formatCzk, formatNumericDate } from "@/lib/shared/czech";
import { czechIban, spayd } from "@/lib/shared/qr-payment";
import { campPageTitle } from "@/lib/camp/page";

/**
 * "Platba" (design/DESIGN.md §29.7, 5): the account, the amount and the message, two of them to copy, and QR Platba
 * without the variable symbol, which each family gets in its confirmation.
 */
export function CampPayment({ camp }: { camp: CampPage }) {
  const { account, due } = camp.payment;
  const title = campPageTitle(camp.year);
  const rows = [
    { label: "Číslo účtu", value: account, copy: true },
    { label: "Částka", value: formatCzk(camp.price) },
    { label: "Variabilní symbol", value: "z potvrzovacího e-mailu" },
    { label: "Zpráva", value: `${title} – jméno dítěte`, copy: true },
    { label: "Splatnost", value: formatNumericDate(due) },
  ];
  return (
    <section
      aria-labelledby="platba"
      className="flex flex-col gap-3 rounded-24 bg-blue-tint p-5 md:rounded-26 md:p-6 lg:rounded-28 lg:p-7"
    >
      <h2 id="platba" className="text-20 font-bold md:text-24 lg:text-28">
        Platba
      </h2>
      <div className="flex flex-wrap items-start gap-4">
        <dl className="min-w-0 flex-1 basis-65">
          {rows.map(({ label, value, copy }) => (
            <div key={label} className="flex items-center gap-2.5 border-t border-line py-2">
              <dt className="w-29.5 flex-none text-14 text-muted md:w-37.5">{label}</dt>
              <dd className="min-w-0 flex-1 text-16 font-bold">{value}</dd>
              {copy && <CopyIconButton text={value} what={label} />}
            </div>
          ))}
        </dl>
        <QrCode
          text={spayd({ iban: czechIban(account), amount: camp.price, message: title })}
          label={`QR Platba: ${title}, ${formatCzk(camp.price)}, variabilní symbol doplňte z potvrzovacího e-mailu`}
          className="size-33 flex-none rounded-14"
        />
      </div>
      <p className="text-14 text-ink-2">
        Platbu prosím posílejte až po potvrzení přihlášky – variabilní symbol je pro každé dítě jiný.
      </p>
    </section>
  );
}
