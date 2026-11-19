import { Link } from "@tanstack/react-router";
import { ShoppingCart, Warehouse } from "lucide-react";
import { useCart } from "@/lib/cart";

export function AppHeader() {
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-20 bg-ink text-ink-foreground">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <Warehouse className="size-6 text-primary" />
          <span className="font-display text-lg">מחסן סיבים</span>
        </Link>
        <Link to="/cart" className="relative rounded-full p-2" aria-label="סל">
          <ShoppingCart className="size-6" />
          {count > 0 && (
            <span className="absolute -top-1 -left-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">
              {count}
            </span>
          )}
        </Link>
      </div>
      <div className="fiber-line h-1" />
    </header>
  );
}
