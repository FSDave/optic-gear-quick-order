import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CartLine = { id: string; name: string; catalog_number: string | null; unit: string; qty: number };
export type MessageFormat = { template: string; line: string };

export const DEFAULT_FORMAT: MessageFormat = {
  template: "*הזמנת ציוד מהמחסן*\nמתקין: {installer}\n\n{items}\n\nסה״כ פריטים: {total}\n\nהערות: {notes}",
  line: "{n}. {name}{catalog} — {qty} {unit}",
};

export const PLACEHOLDERS_HELP = {
  template: "{installer} שם המתקין · {items} רשימת הפריטים · {total} סה״כ · {notes} הערות · {date} תאריך",
  line: "{n} מספר · {name} שם · {catalog} מס׳ קטלוג · {qty} כמות · {unit} יחידה",
};

const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? v[k]! : m));

export function buildOrderMessage(lines: CartLine[], installer: string, notes: string, format: MessageFormat = DEFAULT_FORMAT, date = new Date()): string {
  const items = lines.map((l, i) =>
    fill(format.line, {
      n: String(i + 1), name: l.name, qty: String(l.qty), unit: l.unit,
      catalog: l.catalog_number ? ` (מס׳ קטלוג: ${l.catalog_number})` : "",
    })).join("\n");
  const values = {
    installer: installer.trim(), notes: notes.trim(), items,
    total: String(lines.reduce((s, l) => s + l.qty, 0)), date: date.toLocaleDateString("he-IL"),
  };
  // Drop template lines whose optional value (installer / notes) is empty.
  const kept = format.template.split("\n").filter((ln) =>
    !((ln.includes("{installer}") && !values.installer) || (ln.includes("{notes}") && !values.notes)));
  return fill(kept.join("\n"), values).replace(/\n{3,}/g, "\n\n").trim();
}

/** No phone number: WhatsApp opens and lets the user pick the contact. */
export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export const messageFormatQuery = queryOptions({
  queryKey: ["settings", "message-format"],
  queryFn: async (): Promise<MessageFormat> => {
    const { data } = await supabase.from("app_settings").select("key, value").in("key", ["msg_template", "msg_line"]);
    const get = (k: string) => data?.find((r) => r.key === k)?.value;
    return { template: get("msg_template") || DEFAULT_FORMAT.template, line: get("msg_line") || DEFAULT_FORMAT.line };
  },
});
