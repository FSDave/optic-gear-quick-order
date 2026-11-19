import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ChevronLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { categoriesQuery, productsQuery } from "@/lib/catalog";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ProductCard } from "@/components/ProductCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "מחסן סיבים — קטגוריות ציוד" },
      { name: "description", content: "ראוטרים, מודמים, ממירים, כבלי סיב ומחברים — בחרו ושלחו הזמנה בוואטסאפ." },
      { property: "og:title", content: "מחסן סיבים — קטגוריות ציוד" },
      { property: "og:description", content: "בחרו ציוד מהמחסן ושלחו הזמנה בוואטסאפ." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: cats = [], isLoading } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const [q, setQ] = useState("");
  const top = cats.filter((c) => !c.parent_id);
  const term = q.trim().toLowerCase();
  const results = term
    ? products.filter((p) => p.active && (p.name.toLowerCase().includes(term) || p.catalog_number?.toLowerCase().includes(term)))
    : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl">מה צריך היום?</h1>
        <p className="text-sm text-muted-foreground">בחרו קטגוריה או חפשו מוצר</p>
      </div>
      <div className="relative">
        <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש לפי שם או מספר קטלוג" className="h-11 bg-card pr-9" />
      </div>
      {term ? (
        <div className="space-y-2">
          {results.length === 0 && <p className="text-muted-foreground">לא נמצאו מוצרים</p>}
          {results.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />)}
          {top.map((c) => {
            const subs = cats.filter((s) => s.parent_id === c.id).length;
            return (
              <Link key={c.id} to="/category/$id" params={{ id: c.id }}
                className="group flex flex-col justify-between rounded-xl border bg-card p-4 transition hover:border-primary">
                <div className="flex size-12 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <CategoryIcon name={c.icon} className="size-6" />
                </div>
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <p className="font-display text-lg leading-tight">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{subs} תתי־קטגוריות</p>
                  </div>
                  <ChevronLeft className="size-5 text-muted-foreground group-hover:text-primary" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
      <div className="pt-6 text-center">
        <Link to="/admin" className="text-xs text-muted-foreground underline">כניסת מנהל</Link>
      </div>
    </div>
  );
}
