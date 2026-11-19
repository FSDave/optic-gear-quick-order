export type CartLine = { id: string; name: string; catalog_number: string | null; unit: string; qty: number };

export function buildOrderMessage(lines: CartLine[], installer: string, notes: string): string {
  const parts = ["*הזמנת ציוד מהמחסן*"];
  if (installer.trim()) parts.push(`מתקין: ${installer.trim()}`);
  parts.push("");
  lines.forEach((l, i) => {
    parts.push(`${i + 1}. ${l.name}${l.catalog_number ? ` (מס׳ קטלוג: ${l.catalog_number})` : ""} — ${l.qty} ${l.unit}`);
  });
  parts.push("", `סה״כ פריטים: ${lines.reduce((s, l) => s + l.qty, 0)}`);
  if (notes.trim()) parts.push("", `הערות: ${notes.trim()}`);
  return parts.join("\n");
}

/** No phone number: WhatsApp opens and lets the user pick the contact. */
export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
