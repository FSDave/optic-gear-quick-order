import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { categoriesQuery, productsQuery } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/category/$id")({
  head: () => ({
    meta: [
      { title: "קטגוריה — מחסן סיבים" },
      { name: "description", content: "מוצרים בקטגוריה" },
      { property: "og:title", content: "קטגוריה — מחסן סיבים" },
      { property: "og:description", content: "מוצרים בקטגוריה" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CategoryPage,
});

function CategoryPage() {
  const { id } = Route.useParams();
  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const [sub, setSub] = useState<string | "all">("all");
  const cat = cats.find((c) => c.id === id);
  const subs = cats.filter((c) => c.parent_id === id);
  const ids = sub === "all" ? [id, ...subs.map((s) => s.id)] : [sub];
  const list = products.filter((p) => p.active && ids.includes(p.category_id));

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronRight className="size-4" /> כל הקטגוריות
      </Link>
      <h1 className="text-2xl">{cat?.name ?? "…"}</h1>
      {subs.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {[{ id: "all", name: "הכל" }, ...subs].map((s) => (
            <button key={s.id} onClick={() => setSub(s.id)}
              className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition",
                sub === s.id ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-2">
        {list.length === 0 && <p className="text-muted-foreground">אין מוצרים כאן עדיין</p>}
        {list.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}
