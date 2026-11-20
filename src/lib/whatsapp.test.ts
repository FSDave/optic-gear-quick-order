import { describe, it, expect } from "vitest";
import { buildOrderMessage, whatsappShareUrl } from "./whatsapp";

describe("whatsapp order", () => {
  it("lists items with quantities and total", () => {
    const msg = buildOrderMessage([{ id: "1", name: "ראוטר", catalog_number: "R1", unit: "יח׳", qty: 3 }], "דוד", "");
    expect(msg).toContain("1. ראוטר (מס׳ קטלוג: R1) — 3 יח׳");
    expect(msg).toContain("סה״כ פריטים: 3");
  });
  it("opens WhatsApp without a fixed number so the contact is chosen", () => {
    expect(whatsappShareUrl("hi")).toBe("https://wa.me/?text=hi");
  });
});

describe("custom message format", () => {
  const line = { id: "1", name: "ראוטר", catalog_number: null, unit: "יח׳", qty: 2 };
  it("uses the admin's template and line format", () => {
    const msg = buildOrderMessage([line], "דוד", "", { template: "הזמנה של {installer}\n{items}", line: "{qty} x {name}" });
    expect(msg).toBe("הזמנה של דוד\n2 x ראוטר");
  });
  it("drops the notes line when notes are empty", () => {
    expect(buildOrderMessage([line], "", "")).not.toContain("הערות");
  });
});
