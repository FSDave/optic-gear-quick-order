/** PBKDF2 hashing via WebCrypto (works on the edge runtime). */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** DB-stored password wins over the ADMIN_PASSWORD env var once it has been changed. */
export async function checkAdminPassword(password: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("admin_credentials").select("password_hash, salt").eq("id", 1).maybeSingle();
  if (data) return (await hashPassword(password, data.salt)) === data.password_hash;
  const p = process.env["ADMIN_PASSWORD"];
  return !!p && password === p;
}
