// Czech account numbers and the QR Platba string, for the parish's gifts (Finanční podpora) and the camp's payment.

const matchAccount = (account: string) => /^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/.exec(account.replace(/\s/g, ""));

/** Whether `account` is written as a Czech account number: "19-2000145399/0800". */
export const isCzechAccount = (account: string) => matchAccount(account) !== null;

/**
 * The IBAN of a Czech account number ("19-2000145399/0800", the prefix optional): CZ, the two check digits
 * (ISO 13616, mod 97) and the bank code, prefix and number padded to 4 + 6 + 10 digits.
 */
export function czechIban(account: string): string {
  const match = matchAccount(account);
  if (!match) throw new Error(`Not a Czech account number: ${account}`);
  const [, prefix = "", number, bank] = match;
  const bban = bank + prefix.padStart(6, "0") + number.padStart(10, "0");
  // "CZ00" moved to the end, letters as numbers (C = 12, Z = 35).
  const remainder = BigInt(`${bban}123500`) % BigInt(97);
  return `CZ${String(BigInt(98) - remainder).padStart(2, "0")}${bban}`;
}

type SpaydInput = { iban: string; message: string; amount?: number; variableSymbol?: string };

/**
 * The QR Platba string (SPAYD 1.0, Czech Banking Association) the payer's bank app fills in from: the account,
 * the message and, when given, the amount (whole Kč) and the variable symbol. `*` separates the fields, so it is removed from
 * values; the message is cut to the standard's 60 characters.
 */
export function spayd({ iban, message, amount, variableSymbol }: SpaydInput): string {
  const clean = (value: string) => value.replaceAll("*", "").trim();
  return [
    "SPD*1.0",
    `ACC:${iban}`,
    ...(amount === undefined ? [] : [`AM:${amount}.00`]),
    "CC:CZK",
    `MSG:${clean(message).slice(0, 60)}`,
    ...(variableSymbol === undefined ? [] : [`X-VS:${clean(variableSymbol)}`]),
  ].join("*");
}
