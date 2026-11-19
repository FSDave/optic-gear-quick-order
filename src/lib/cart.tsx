import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CartLine } from "./whatsapp";
import type { Product } from "./catalog";

type Ctx = {
  lines: CartLine[];
  add: (p: Product) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  count: number;
  qtyOf: (id: string) => number;
};
const CartContext = createContext<Ctx | null>(null);
const KEY = "warehouse-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setLines(JSON.parse(raw)); } catch {}
  }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(lines)); }, [lines]);

  const setQty = (id: string, qty: number) =>
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.id !== id) : ls.map((l) => (l.id === id ? { ...l, qty } : l))));
  const add = (p: Product) =>
    setLines((ls) => {
      const ex = ls.find((l) => l.id === p.id);
      if (ex) return ls.map((l) => (l.id === p.id ? { ...l, qty: l.qty + 1 } : l));
      return [...ls, { id: p.id, name: p.name, catalog_number: p.catalog_number, unit: p.unit, qty: 1 }];
    });
  return (
    <CartContext.Provider
      value={{
        lines, add, setQty, clear: () => setLines([]),
        count: lines.reduce((s, l) => s + l.qty, 0),
        qtyOf: (id) => lines.find((l) => l.id === id)?.qty ?? 0,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart outside provider");
  return c;
}
