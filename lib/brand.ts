/** Réseau déduit des plages officielles de préfixes (quand le BIN est inconnu). */
export function brandFromPrefix(d: string): string | null {
  const n = (len: number) => Number(d.slice(0, len));
  if (/^3[47]/.test(d)) return "AMERICAN EXPRESS";
  if (n(4) >= 3528 && n(4) <= 3589) return "JCB";
  if (/^(36|38|39|30[0-5])/.test(d)) return "DINERS CLUB";
  if (/^62/.test(d)) return "UNIONPAY";
  if (/^(6011|65|64[4-9])/.test(d)) return "DISCOVER";
  if (n(4) >= 2200 && n(4) <= 2204) return "MIR";
  if (/^5[1-5]/.test(d) || (n(4) >= 2221 && n(4) <= 2720)) return "MASTERCARD";
  if (/^(50|5[6-9]|6)/.test(d)) return "MAESTRO";
  if (/^4/.test(d)) return "VISA";
  return null;
}
