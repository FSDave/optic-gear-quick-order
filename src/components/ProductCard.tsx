import { Minus, Plus, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QtyInput } from "@/components/QtyInput";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/catalog";

export function ProductCard({ p }: { p: Product }) {
  const { add, setQty, qtyOf } = useCart();
  const q = qtyOf(p.id);
  return (
    <div className="flex gap-3 rounded-xl border bg-card p-3">
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} className="size-full object-cover" loading="lazy" />
        ) : (
          <Package className="size-8 text-muted-foreground" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <p className="font-semibold leading-tight">{p.name}</p>
          {p.catalog_number && <p className="text-xs text-muted-foreground">מס׳ קטלוג: <span dir="ltr">{p.catalog_number}</span></p>}
          {p.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.description}</p>}
        </div>
        <div className="mt-2 flex justify-end">
          {q === 0 ? (
            <Button size="sm" onClick={() => add(p)}><Plus /> הוסף</Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" className="size-8" onClick={() => setQty(p.id, q - 1)} aria-label="הפחת"><Minus /></Button>
              <QtyInput value={q} onChange={(n) => setQty(p.id, n)} />
              <Button size="icon" className="size-8" onClick={() => setQty(p.id, q + 1)} aria-label="הוסף"><Plus /></Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
