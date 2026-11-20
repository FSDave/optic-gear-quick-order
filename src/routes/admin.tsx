import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogOut, Pencil, Plus, Trash2, Package, ImagePlus } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { adminLogin, changeAdminPassword } from "@/lib/admin-login.functions";
import { DEFAULT_FORMAT, PLACEHOLDERS_HELP, buildOrderMessage, messageFormatQuery } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { categoriesQuery, productsQuery, type Category, type Product } from "@/lib/catalog";
import { ICON_OPTIONS, CategoryIcon } from "@/components/CategoryIcon";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ניהול — מחסן סיבים" },
      { name: "description", content: "ניהול מוצרים וקטגוריות" },
      { property: "og:title", content: "ניהול — מחסן סיבים" },
      { property: "og:description", content: "ניהול מוצרים וקטגוריות" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    supabase.from("user_roles").select("role").eq("user_id", session.user.id).eq("role", "admin")
      .then(({ data }) => setIsAdmin((data?.length ?? 0) > 0));
  }, [session]);

  if (session === undefined) return null;
  if (!session) return <LoginForm />;
  if (isAdmin === null) return <p className="text-muted-foreground">בודק הרשאות…</p>;
  if (!isAdmin)
    return (
      <div className="space-y-3 py-10 text-center">
        <p>לחשבון הזה אין הרשאת מנהל.</p>
        <Button variant="outline" onClick={() => supabase.auth.signOut()}>התנתקות</Button>
      </div>
    );
  return <AdminPanel email={session.user.email ?? ""} />;
}

function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminLogin({ data: { username, password } });
      if (!res.ok) { toast.error("שם משתמש או סיסמה שגויים"); return; }
      const { error } = await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token });
      if (error) toast.error("ההתחברות נכשלה");
    } catch {
      toast.error("ההתחברות נכשלה");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-sm space-y-3 rounded-xl border bg-card p-6">
      <h1 className="text-2xl">כניסת מנהל</h1>
      <Input dir="ltr" required placeholder="שם משתמש" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
      <Input type="password" dir="ltr" required placeholder="סיסמה" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <Button className="w-full" disabled={busy}>כניסה</Button>
    </form>
  );
}

function AdminPanel({ email }: { email: string }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl">ניהול המחסן</h1>
          <p className="text-xs text-muted-foreground" dir="ltr">{email}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => supabase.auth.signOut()}><LogOut /> יציאה</Button>
      </div>
      <Tabs defaultValue="products" dir="rtl">
        <TabsList className="w-full">
          <TabsTrigger value="products" className="flex-1">מוצרים</TabsTrigger>
          <TabsTrigger value="categories" className="flex-1">קטגוריות</TabsTrigger>
          <TabsTrigger value="settings" className="flex-1">הגדרות</TabsTrigger>
        </TabsList>
        <TabsContent value="products"><ProductsAdmin /></TabsContent>
        <TabsContent value="categories"><CategoriesAdmin /></TabsContent>
        <TabsContent value="settings"><div className="space-y-4 pt-2"><MessageFormatAdmin /><PasswordAdmin /></div></TabsContent>
      </Tabs>
    </div>
  );
}

function categoryLabel(cats: Category[], id: string) {
  const c = cats.find((x) => x.id === id);
  if (!c) return "";
  const parent = c.parent_id ? cats.find((x) => x.id === c.parent_id) : null;
  return parent ? `${parent.name} › ${c.name}` : c.name;
}

function CategorySelect({ cats, value, onChange, topOnly }: { cats: Category[]; value: string; onChange: (v: string) => void; topOnly?: boolean }) {
  const top = cats.filter((c) => !c.parent_id);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
      <option value="">{topOnly ? "— קטגוריה ראשית —" : "בחרו קטגוריה"}</option>
      {top.map((t) => (
        <optgroup key={t.id} label={t.name}>
          <option value={t.id}>{t.name}</option>
          {!topOnly && cats.filter((s) => s.parent_id === t.id).map((s) => <option key={s.id} value={s.id}>{t.name} › {s.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

function ProductsAdmin() {
  const qc = useQueryClient();
  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [filter, setFilter] = useState("");
  const list = products.filter((p) => !filter || p.name.includes(filter) || p.catalog_number?.toLowerCase().includes(filter.toLowerCase()));

  const remove = async (p: Product) => {
    if (!confirm(`למחוק את "${p.name}"?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  return (
    <div className="space-y-3 pt-2">
      <div className="flex gap-2">
        <Input placeholder="חיפוש…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <Button onClick={() => setEditing({ unit: "יח׳", active: true })}><Plus /> מוצר</Button>
      </div>
      <div className="divide-y rounded-xl border bg-card">
        {list.map((p) => (
          <div key={p.id} className="flex items-center gap-3 p-3">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
              {p.image_url ? <img src={p.image_url} alt="" className="size-full object-cover" /> : <Package className="size-5 text-muted-foreground" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.name} {!p.active && <span className="text-xs text-muted-foreground">(מוסתר)</span>}</p>
              <p className="truncate text-xs text-muted-foreground">{categoryLabel(cats, p.category_id)}</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => setEditing(p)} aria-label="עריכה"><Pencil /></Button>
            <Button size="icon" variant="ghost" onClick={() => remove(p)} aria-label="מחיקה"><Trash2 /></Button>
          </div>
        ))}
      </div>
      {editing && <ProductDialog cats={cats} initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ProductDialog({ cats, initial, onClose }: { cats: Category[]; initial: Partial<Product>; onClose: () => void }) {
  const qc = useQueryClient();
  const [p, setP] = useState<Partial<Product>>(initial);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    const path = `${crypto.randomUUID()}.${file.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
    if (error) { setBusy(false); { toast.error(error.message); return; } }
    const { data, error: e2 } = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    setBusy(false);
    if (e2 || !data) { toast.error("שגיאה בהעלאת התמונה"); return; }
    setP((x) => ({ ...x, image_url: data.signedUrl }));
  };

  const save = async () => {
    if (!p.name?.trim() || !p.category_id) { toast.error("יש למלא שם וקטגוריה"); return; }
    setBusy(true);
    const row = {
      name: p.name.trim(), category_id: p.category_id, catalog_number: p.catalog_number || null, description: p.description || null,
      image_url: p.image_url || null, unit: p.unit || "יח׳", active: p.active ?? true,
    };
    const { error } = p.id
      ? await supabase.from("products").update(row).eq("id", p.id)
      : await supabase.from("products").insert(row);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("נשמר");
    qc.invalidateQueries({ queryKey: ["products"] });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{p.id ? "עריכת מוצר" : "מוצר חדש"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <label className="flex cursor-pointer items-center gap-3">
            <div className="flex size-20 items-center justify-center overflow-hidden rounded-lg border bg-muted">
              {p.image_url ? <img src={p.image_url} alt="" className="size-full object-cover" /> : <ImagePlus className="size-6 text-muted-foreground" />}
            </div>
            <span className="text-sm font-semibold text-primary">{p.image_url ? "החלפת תמונה" : "הוספת תמונה"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          <Input placeholder="שם המוצר" value={p.name ?? ""} onChange={(e) => setP({ ...p, name: e.target.value })} />
          <CategorySelect cats={cats} value={p.category_id ?? ""} onChange={(v) => setP({ ...p, category_id: v })} />
          <div className="flex gap-2">
            <Input placeholder="מספר קטלוג" dir="ltr" value={p.catalog_number ?? ""} onChange={(e) => setP({ ...p, catalog_number: e.target.value })} />
            <Input placeholder="יחידה" className="w-24" value={p.unit ?? ""} onChange={(e) => setP({ ...p, unit: e.target.value })} />
          </div>
          <Textarea placeholder="תיאור" value={p.description ?? ""} onChange={(e) => setP({ ...p, description: e.target.value })} />
          <label className="flex items-center justify-between text-sm">
            מוצג למתקינים
            <Switch checked={p.active ?? true} onCheckedChange={(v) => setP({ ...p, active: v })} />
          </label>
          <Button className="w-full" onClick={save} disabled={busy}>שמירה</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CategoriesAdmin() {
  const qc = useQueryClient();
  const { data: cats = [] } = useQuery(categoriesQuery);
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const top = cats.filter((c) => !c.parent_id);

  const remove = async (c: Category) => {
    if (!confirm(`למחוק את "${c.name}"? כל תתי־הקטגוריות והמוצרים שבה יימחקו.`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };
  const save = async () => {
    if (!editing?.name?.trim()) { toast.error("יש למלא שם"); return; }
    const row = { name: editing.name.trim(), parent_id: editing.parent_id || null, icon: editing.icon || null, sort_order: editing.sort_order ?? 0 };
    const { error } = editing.id
      ? await supabase.from("categories").update(row).eq("id", editing.id)
      : await supabase.from("categories").insert(row);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["categories"] });
    setEditing(null);
  };

  const Row = ({ c, sub }: { c: Category; sub?: boolean }) => (
    <div className={`flex items-center gap-2 p-3 ${sub ? "pr-10" : ""}`}>
      {!sub && <CategoryIcon name={c.icon} className="size-5 text-primary" />}
      <span className={`flex-1 ${sub ? "text-sm" : "font-semibold"}`}>{c.name}</span>
      {!sub && <Button size="sm" variant="ghost" onClick={() => setEditing({ parent_id: c.id })}><Plus /> תת</Button>}
      <Button size="icon" variant="ghost" onClick={() => setEditing(c)} aria-label="עריכה"><Pencil /></Button>
      <Button size="icon" variant="ghost" onClick={() => remove(c)} aria-label="מחיקה"><Trash2 /></Button>
    </div>
  );

  return (
    <div className="space-y-3 pt-2">
      <Button onClick={() => setEditing({})}><Plus /> קטגוריה ראשית</Button>
      <div className="divide-y rounded-xl border bg-card">
        {top.map((t) => (
          <div key={t.id}>
            <Row c={t} />
            {cats.filter((s) => s.parent_id === t.id).map((s) => <Row key={s.id} c={s} sub />)}
          </div>
        ))}
      </div>
      {editing && (
        <Dialog open onOpenChange={(o) => !o && setEditing(null)}>
          <DialogContent dir="rtl">
            <DialogHeader><DialogTitle>{editing.id ? "עריכת קטגוריה" : editing.parent_id ? "תת־קטגוריה חדשה" : "קטגוריה חדשה"}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="שם" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              <CategorySelect topOnly cats={cats.filter((c) => c.id !== editing.id)} value={editing.parent_id ?? ""} onChange={(v) => setEditing({ ...editing, parent_id: v || null })} />
              {!editing.parent_id && (
                <div className="flex flex-wrap gap-2">
                  {ICON_OPTIONS.map((i) => (
                    <button key={i} type="button" onClick={() => setEditing({ ...editing, icon: i })}
                      className={`rounded-lg border p-2 ${editing.icon === i ? "border-primary bg-accent" : ""}`}>
                      <CategoryIcon name={i} className="size-5" />
                    </button>
                  ))}
                </div>
              )}
              <Input type="number" placeholder="סדר תצוגה" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })} />
              <Button className="w-full" onClick={save}>שמירה</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function MessageFormatAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery(messageFormatQuery);
  const [f, setF] = useState(DEFAULT_FORMAT);
  useEffect(() => { if (data) setF(data); }, [data]);
  const preview = buildOrderMessage(
    [{ id: "1", name: "ראוטר", catalog_number: "R-100", unit: "יח׳", qty: 2 }, { id: "2", name: "מחבר SC", catalog_number: null, unit: "יח׳", qty: 10 }],
    "דוד", "להביא עד מחר", f);
  const save = async () => {
    const { error } = await supabase.from("app_settings").upsert([
      { key: "msg_template", value: f.template }, { key: "msg_line", value: f.line },
    ]);
    if (error) { toast.error(error.message); return; }
    toast.success("נשמר");
    qc.invalidateQueries({ queryKey: ["settings"] });
  };
  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold">נוסח הודעת הוואטסאפ</h2>
      <label className="block space-y-1 text-sm">
        <span>תבנית ההודעה</span>
        <Textarea rows={8} value={f.template} onChange={(e) => setF({ ...f, template: e.target.value })} />
        <span className="block text-xs text-muted-foreground">{PLACEHOLDERS_HELP.template}</span>
      </label>
      <label className="block space-y-1 text-sm">
        <span>שורת פריט</span>
        <Input value={f.line} onChange={(e) => setF({ ...f, line: e.target.value })} />
        <span className="block text-xs text-muted-foreground">{PLACEHOLDERS_HELP.line}</span>
      </label>
      <div>
        <p className="text-sm">תצוגה מקדימה:</p>
        <pre className="mt-1 whitespace-pre-wrap rounded-md bg-muted p-3 font-sans text-sm">{preview}</pre>
      </div>
      <div className="flex gap-2">
        <Button onClick={save}>שמירה</Button>
        <Button variant="outline" onClick={() => setF(DEFAULT_FORMAT)}>חזרה לברירת מחדל</Button>
      </div>
    </div>
  );
}

function PasswordAdmin() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm2, setConfirm2] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 6) { toast.error("הסיסמה החדשה חייבת להכיל לפחות 6 תווים"); return; }
    if (next !== confirm2) { toast.error("הסיסמאות אינן תואמות"); return; }
    setBusy(true);
    try {
      const res = await changeAdminPassword({ data: { current, next } });
      if (!res.ok) { toast.error(res.error === "wrong" ? "הסיסמה הנוכחית שגויה" : "אין הרשאה"); return; }
      toast.success("הסיסמה עודכנה");
      setCurrent(""); setNext(""); setConfirm2("");
    } catch { toast.error("שגיאה בעדכון הסיסמה"); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold">שינוי סיסמת מנהל</h2>
      <Input type="password" dir="ltr" required placeholder="סיסמה נוכחית" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <Input type="password" dir="ltr" required placeholder="סיסמה חדשה" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      <Input type="password" dir="ltr" required placeholder="אימות סיסמה חדשה" autoComplete="new-password" value={confirm2} onChange={(e) => setConfirm2(e.target.value)} />
      <Button disabled={busy}>עדכון סיסמה</Button>
    </form>
  );
}
