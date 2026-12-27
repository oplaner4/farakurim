import { describe, expect, it } from "vitest";
import { czechIban, isCzechAccount, spayd } from "./qr-payment";

/** ISO 13616 check: the IBAN with its first four characters moved to the end, as a number, mod 97 is 1. */
function ibanIsValid(iban: string): boolean {
  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  return BigInt(digits) % BigInt(97) === BigInt(1);
}

describe("czechIban", () => {
  it("matches the Czech National Bank's example with a prefix", () => {
    expect(czechIban("19-2000145399/0800")).toBe("CZ6508000000192000145399");
  });

  it("pads an account without a prefix", () => {
    const iban = czechIban("247704317/0300");
    expect(iban).toMatch(/^CZ\d{2}03000000000247704317$/);
    expect(ibanIsValid(iban)).toBe(true);
  });

  it("ignores spaces", () => {
    expect(czechIban(" 19-2000145399 / 0800 ")).toBe("CZ6508000000192000145399");
  });

  it.each(["247704317", "247704317/03", "abc/0300"])("rejects %s", (account) => {
    expect(() => czechIban(account)).toThrow();
  });
});

describe("spayd", () => {
  it("builds the QR Platba string without an amount", () => {
    expect(spayd({ iban: "CZ6508000000192000145399", variableSymbol: "5555", message: "Dar – Budova fary" })).toBe(
      "SPD*1.0*ACC:CZ6508000000192000145399*CC:CZK*MSG:Dar – Budova fary*X-VS:5555",
    );
  });

  it("drops the field separator from values and cuts the message to 60 characters", () => {
    const value = spayd({ iban: "CZ65", variableSymbol: "55*55", message: `a*b${"x".repeat(80)}` });
    expect(value).toContain("*X-VS:5555");
    expect(value).toContain(`*MSG:ab${"x".repeat(58)}*`);
  });

  it("adds an amount and leaves out a variable symbol the payer has yet to get", () => {
    expect(spayd({ iban: "CZ65", message: "Tábor 2027", amount: 2900 })).toBe(
      "SPD*1.0*ACC:CZ65*AM:2900.00*CC:CZK*MSG:Tábor 2027",
    );
  });
});

describe("isCzechAccount", () => {
  it("tells an account number from another text", () => {
    expect(isCzechAccount("19-2000145399/0800")).toBe(true);
    expect(isCzechAccount("CZ6508000000192000145399")).toBe(false);
  });
});
