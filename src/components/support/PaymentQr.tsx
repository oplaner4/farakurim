import { QrCode } from "@/components/ui/QrCode";
import { parish } from "@/content/loaders/parish";
import { czechIban, spayd } from "@/lib/shared/qr-payment";

type Props = { variableSymbol: string; project: string };

/**
 * QR Platba for a gift to one project (§22.1): the parish account, the variable symbol and "Dar – <project>",
 * no amount. Hidden on mobile: you cannot scan your own screen.
 */
export function PaymentQr({ variableSymbol, project }: Props) {
  const iban = czechIban(parish.bankAccount);
  return (
    <div className="hidden flex-none flex-col items-center gap-1 md:flex">
      <QrCode
        text={spayd({ iban, variableSymbol, message: `Dar – ${project}` })}
        label={`QR Platba: dar na ${project}, variabilní symbol ${variableSymbol}`}
        className="size-24 rounded-8"
      />
      <span aria-hidden="true" className="text-12 font-bold text-orange-ink-deep">
        QR Platba
      </span>
    </div>
  );
}
