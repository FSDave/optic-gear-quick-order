import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkAdminPassword, hashPassword } from "./password";

const ADMIN_EMAIL = "admin@warehouse.local";

/**
 * Checks the username/password against the ADMIN_USERNAME / ADMIN_PASSWORD env vars,
 * then returns a session for the internal admin account (its own password stays random).
 */
export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ username: z.string().max(100), password: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const u = process.env["ADMIN_USERNAME"];
    if (!u || data.username !== u || !(await checkAdminPassword(data.password))) return { ok: false as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
    let user = list?.users.find((x) => x.email === ADMIN_EMAIL);
    if (!user) {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email: ADMIN_EMAIL,
        password: crypto.randomUUID() + crypto.randomUUID(),
        email_confirm: true,
      });
      if (error || !created.user) throw new Error(error?.message ?? "create failed");
      user = created.user;
    }
    await supabaseAdmin.from("user_roles").upsert({ user_id: user.id, role: "admin" }, { onConflict: "user_id,role" });

    const { data: link, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: ADMIN_EMAIL });
    if (linkErr || !link.properties?.hashed_token) throw new Error(linkErr?.message ?? "link failed");

    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const anon = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data: v, error: vErr } = await anon.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
    if (vErr || !v.session) throw new Error(vErr?.message ?? "verify failed");
    return { ok: true as const, access_token: v.session.access_token, refresh_token: v.session.refresh_token };
  });

export const changeAdminPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ current: z.string().max(200), next: z.string().min(6).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: role } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin");
    if (!role?.length) return { ok: false as const, error: "forbidden" };
    if (!(await checkAdminPassword(data.current))) return { ok: false as const, error: "wrong" };
    const salt = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("admin_credentials")
      .upsert({ id: 1, salt, password_hash: await hashPassword(data.next, salt), updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });
