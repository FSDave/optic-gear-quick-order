import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Minus, Plus, Trash2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QtyInput } from "@/components/QtyInput";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/lib/cart";
import { buildOrderMessage, whatsappShareUrl, messageFormatQuery } from "@/lib/whatsapp";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "הסל שלי — מחסן סיבים" },
      { name: "description", content: "סיכום הזמנה ושליחה בוואטסאפ" },
      { property: "og:title", content: "הסל שלי — מחסן סיבים" },
      { property: "og:description", content: "סיכום הזמנה ושליחה בוואטסאפ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { lines, setQty, clear } = useCart();
  const [installer, setInstaller] = useState("");
  const [notes, setNotes] = useState("");
  const { data: format } = useQuery(messageFormatQuery);
  useEffect(() => { setInstaller(localStorage.getItem("installer-name") ?? ""); }, []);

  const send = () => {
    localStorage.setItem("installer-name", installer);
    window.open(whatsappShareUrl(buildOrderMessage(lines, installer, notes, format)), "_blank");
  };

  if (lines.length === 0)
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl">הסל ריק</h1>
        <Button asChild className="mt-4"><Link to="/">לבחירת ציוד</Link></Button>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl">הסל שלי</h1>
        <Button variant="ghost" size="sm" onClick={clear}><Trash2 /> ניקוי</Button>
      </div>
      <div className="divide-y rounded-xl border bg-card">
        {lines.map((l) => (
          <div key={l.id} className="flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="font-semibold">{l.name}</p>
              {l.catalog_number && <p className="text-xs text-muted-foreground">מס׳ קטלוג: <span dir="ltr">{l.catalog_number}</span></p>}
            </div>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" className="size-8" onClick={() => setQty(l.id, l.qty - 1)} aria-label="הפחת"><Minus /></Button>
              <QtyInput value={l.qty} onChange={(n) => setQty(l.id, n)} />
              <Button size="icon" variant="outline" className="size-8" onClick={() => setQty(l.id, l.qty + 1)} aria-label="הוסף"><Plus /></Button>
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-xl border bg-card p-4">
        <Input value={installer} onChange={(e) => setInstaller(e.target.value)} placeholder="שם המתקין" />
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="הערות (לא חובה)" />
      </div>
      <div className="fixed inset-x-0 bottom-0 border-t bg-background/95 p-4 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <Button onClick={send} size="lg" variant="whatsapp" className="h-12 w-full text-base">
            <MessageCircle /> שליחת הזמנה בוואטסאפ
          </Button>
          <p className="mt-1 text-center text-xs text-muted-foreground">וואטסאפ ייפתח — בחרו איש קשר ולחצו שליחה</p>
        </div>
      </div>
    </div>
  );
}
