// FAZOS KOMPAS: registracija, prijava Googleom, brisanje računa, nova lozinka, predložak uputnice, e-mail, ankete i AI.
// Provjera prijave radi se ovdje jer registracija mora raditi i bez prijave.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { mailOn, sendMail, welcomeOf } from "./mail.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400" };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const bad = (message: string, status = 400) => out({ message }, status);
const caller = (req: Request) => createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false }, global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
const s = (v: unknown, n = 120) => String(v ?? "").trim().slice(0, n);

// osoba koju je Google potvrdio; mail se uzima samo iz provjerene prijave, nikad iz zahtjeva
async function googleUser(req: Request) {
  const { data } = await admin.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "")), u = data?.user, mail = (u?.email ?? "").toLowerCase();
  const g = u?.identities?.find((i: any) => i.provider === "google" && String(i.identity_data?.email ?? "").toLowerCase() === mail && i.identity_data?.email_verified !== false);
  return u && mail && g ? { u, mail, name: s(g.identity_data?.full_name ?? g.identity_data?.name, 100) } : null;
}
const secret = () => [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");

async function google(req: Request, b: any) {
  const g = await googleUser(req);
  if (!g) return bad("Prijava Googleom nije uspjela. Pokušajte ponovno.", 401);
  // račun je prije izrađen lozinkom, a mail tada nije bio provjeren: ta lozinka i stare prijave prestaju vrijediti
  if (g.u.identities!.some((i: any) => i.provider === "email") && !g.u.app_metadata?.google_ok) {
    const { error } = await admin.auth.admin.updateUserById(g.u.id, { password: secret(), app_metadata: { google_ok: true } });
    if (error) { console.error("google", error.message); return bad("Prijava Googleom nije uspjela. Pokušajte ponovno."); }
    return out({ again: true });
  }
  const { data, error } = await admin.rpc("kompas_google", { uid: g.u.id, mail: g.mail });
  if (error) { console.error("kompas_google", error.message); return bad("Prijava Googleom trenutačno ne radi. Pokušajte kasnije.", 503); }
  if (b.cancel === true && !data.known) { await admin.auth.admin.deleteUser(g.u.id); return out({ ok: true }); }
  return out({ ...data, email: g.mail, name: g.name });
}

// student s popisa odobren je bez administratora, pa mu poruku šalje poslužitelj; registracija ne čeka poštu
const later = (p: Promise<unknown>) => { const e = (globalThis as any).EdgeRuntime; return e?.waitUntil ? void e.waitUntil(p) : p; };
async function welcome(uid: string, to: string) {
  try {
    if (!mailOn()) return;
    const { data: d } = await admin.rpc("kompas_welcome", { uid }); if (!d) return;
    const m = welcomeOf(d); if (!await sendMail(to, m.subj, m.title, m.text)) await admin.rpc("kompas_welcome", { uid, done: true });
  } catch (e: any) { console.error("welcome", e?.message); }
}

async function register(req: Request, b: any) {
  if (b.web2) return bad("Registracija nije uspjela.");
  const g = b.google === true ? await googleUser(req) : null;
  if (b.google === true && !g) return bad("Prijava Googleom je istekla. Pokušajte ponovno.", 401);
  const role = s(b.role, 20), email = g ? g.mail : s(b.email, 160).toLowerCase(), password = String(b.password ?? ""), name = s(b.name, 100).replace(/\s+/g, " ");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad("E-mail adresa nije ispravna.");
  if (!g && (password.length < 8 || password.length > 72)) return bad("Lozinka mora imati od 8 do 72 znaka.");
  if (name.length < 3) return bad("Upišite ime i prezime.");
  const { data: free, error: busy } = await admin.rpc("kompas_can_register");
  if (busy) { console.error("can_register", busy.message); return bad("Registracija trenutačno ne radi. Pokušajte kasnije.", 503); }
  if (!free) return bad("Trenutačno je previše registracija na čekanju. Pokušajte kasnije.", 429);
  const p: Record<string, unknown> = { role, name, email, city: s(b.city, 80), consents: {}, ...(g ? { verified: g.mail } : {}) };
  for (const k of ["employers", "ai", "mentor", "alumni", "events", "gps", "photos", "farm"]) (p.consents as any)[k] = b.consents?.[k] === true;
  if (role === "admin" || role === "employer") p.code = s(b.code, 60);
  if (role === "employer") {
    if (!p.code) return bad("Upišite kod koji ste dobili od administratora.");
    const c = b.company ?? {}, web = s(c.web, 200);
    if (!s(c.name)) return bad("Upišite naziv tvrtke.");
    p.company = { name: s(c.name), industry: s(c.industry), city: s(b.city, 80), web: /^https:\/\//.test(web) ? web : "", evp: "", about: "", benefits: "" };
  }
  if (role === "student" || role === "alumni") {
    const [first, ...rest] = name.split(" ");
    Object.assign(p, { county: s(b.county, 60), program: s(b.program, 80), year: s(b.year, 40), interests: s(b.interests, 300), jmbag: s(b.jmbag, 20), opg: { has: b.opg?.has === true, types: (Array.isArray(b.opg?.types) ? b.opg.types : []).slice(0, 12).map((x: unknown) => s(x, 40)) }, cv: { personal: { first, last: rest.join(" "), email, city: s(b.city, 80), country: "Hrvatska" } } });
  }
  if (g) {
    const r = await admin.rpc("kompas_register", { uid: g.u.id, p });
    if (r.error) { if (r.error.code !== "P0001") console.error("register", r.error.message); return bad(r.error.code === "P0001" ? r.error.message : r.error.code === "23505" ? "Već ste registrirani. Osvježite stranicu." : "Registracija nije uspjela."); }
    if (r.data?.approved && role === "student") await later(welcome(g.u.id, g.mail));
    return out(r.data);
  }
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) {
    const m = error?.message ?? "";
    if (/already|exists|registered/i.test(m)) return bad("Račun s tom e-mail adresom već postoji. Prijavite se lozinkom ili Googleom.");
    if (/weak|password/i.test(m)) return bad("Lozinka je preslaba. Odaberite dužu.");
    console.error("createUser", m); return bad("Registracija nije uspjela. Pokušajte ponovno.");
  }
  const r = await admin.rpc("kompas_register", { uid: data.user.id, p });
  if (r.error) { await admin.auth.admin.deleteUser(data.user.id); if (r.error.code !== "P0001") console.error("register", r.error.message); return bad(r.error.code === "P0001" ? r.error.message : "Registracija nije uspjela."); }
  return out(r.data);
}

async function erase(req: Request, b: any) {
  const target = s(b.target, 60);
  const { data, error } = await caller(req).rpc("kompas_erase", { target });
  if (error) return bad(error.code === "P0001" ? error.message : "Brisanje nije uspjelo.", 403);
  if (!data) return bad("Račun ne postoji.", 404);
  const { data: files } = await admin.storage.from("slike").list(target, { limit: 1000 });
  if (files?.length) await admin.storage.from("slike").remove(files.map((f: any) => `${target}/${f.name}`));
  const d = await admin.auth.admin.deleteUser(target);
  if (d.error) { console.error("deleteUser", d.error.message); return bad("Podaci su obrisani, ali prijava nije. Pokušajte ponovno."); }
  return out({ ok: true });
}

async function reset(req: Request, b: any) {
  const { data } = await caller(req).rpc("kompas_admin");
  if (data !== true) return bad("Samo administrator može postaviti novu lozinku.", 403);
  const abc = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(12));
  const password = [...r].map((x) => abc[x % abc.length]).join("").replace(/(.{4})(?=.)/g, "$1-");
  const { error } = await admin.auth.admin.updateUserById(s(b.target, 60), { password });
  if (error) { console.error("reset", error.message); return bad("Nova lozinka nije postavljena."); }
  return out({ password });
}

// e-mail: šalje samo administrator i samo na adresu postojećeg računa
async function mail(req: Request, b: any) {
  const { data } = await caller(req).rpc("kompas_admin");
  if (data !== true) return bad("Samo administrator može slati poruke.", 403);
  if (!mailOn()) return bad("Slanje e-maila još nije uključeno.", 503);
  const subject = s(b.subject, 150).replace(/\s+/g, " "), title = s(b.title, 150) || subject, text = s(b.text, 5000);
  if (!subject || !text) return bad("Poruka je prazna.");
  // adresa se uzima iz računa, ne iz zahtjeva
  const { data: t } = await admin.auth.admin.getUserById(s(b.target, 60)), to = t?.user?.email;
  if (!to) return bad("Račun ne postoji.", 404);
  const err = await sendMail(to, subject, title, text);
  return err ? bad(err, 502) : out({ ok: true });
}

// anketa o praksi: adresa se čita iz prijave (student) ili iz izrađenog linka (poslodavac), nikad iz zahtjeva
async function anketa(req: Request, b: any) {
  const { data } = await caller(req).rpc("kompas_admin");
  if (data !== true) return bad("Samo administrator može slati ankete.", 403);
  if (!mailOn()) return bad("Slanje e-maila još nije uključeno.", 503);
  const subject = s(b.subject, 150).replace(/\s+/g, " "), title = s(b.title, 150) || subject, text = s(b.text, 5000);
  if (!subject || !text) return bad("Poruka je prazna.");
  const { data: to } = await admin.rpc("kompas_anketa_mail", { kd: b.kind === "p" ? "p" : "s", ref: s(b.ref, 160) });
  if (!to) return bad("Nema ispravne e-mail adrese.", 404);
  const err = await sendMail(to, subject, title, text, "Poruku ste dobili jer sudjelujete u stručnoj praksi Fakulteta agrobiotehničkih znanosti Osijek.");
  return err ? bad(err, 502) : out({ ok: true });
}

// uputnica za praksu: potpis koordinatora i vlastiti predložak stoje u privatnom spremniku, dostupni samo administratorima
const TPL: Record<string, [string, number, string]> = { sign: ["potpis", 400000, "image/png"], docx: ["uputnica.docx", 3200000, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"] };
const to64 = (u: Uint8Array) => { let o = ""; for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(o); };
async function predlozak(req: Request, b: any) {
  const { data } = await caller(req).rpc("kompas_admin");
  if (data !== true) return bad("Predložak uputnice vidi samo administrator.", 403);
  const box = admin.storage.from("predlosci"), t = TPL[String(b.kind ?? "")];
  if (t && b.data === null) await box.remove([t[0]]);
  else if (t) {
    let u: Uint8Array; try { u = Uint8Array.from(atob(String(b.data ?? "")), (c) => c.charCodeAt(0)); } catch { return bad("Datoteka nije ispravna."); }
    const ok = b.kind === "docx" ? u[0] === 0x50 && u[1] === 0x4b : (u[0] === 0x89 && u[1] === 0x50) || (u[0] === 0xff && u[1] === 0xd8);
    if (!ok || u.length > t[1]) return bad(b.kind === "docx" ? "Predložak mora biti Word dokument do 3 MB." : "Potpis mora biti slika PNG ili JPG do 300 kB.");
    const { error } = await box.upload(t[0], u, { upsert: true, contentType: t[2] });
    if (error) { console.error("predlozak", error.message); return bad("Spremanje nije uspjelo. Pokušajte ponovno.", 502); }
  }
  const get = async (n: string) => { const { data: f } = await box.download(n); return f ? to64(new Uint8Array(await f.arrayBuffer())) : null; };
  return out({ sign: await get(TPL.sign[0]), docx: await get(TPL.docx[0]) });
}

async function ai(req: Request, b: any) {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return bad("AI još nije uključen. Administrator treba dodati ključ.", 503);
  const { data } = await caller(req).rpc("kompas_ai");
  if (data !== true) return bad("Dosegli ste dnevno ograničenje AI upita.", 429);
  const messages = (Array.isArray(b.messages) ? b.messages : []).slice(-40).map((m: any) => ({ role: m.role === "assistant" ? "assistant" : "user", content: s(m.content, 60000) })).filter((m: any) => m.content);
  if (!messages.length || JSON.stringify(messages).length > 160000) return bad("Upit je prazan ili predug.");
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ model: Deno.env.get("AI_MODEL") ?? "claude-haiku-5-5", max_tokens: 4000, messages }) });
  const j = await r.json().catch(() => null);
  if (!r.ok) { console.error("AI", r.status, j?.error?.type, j?.error?.message); return bad("AI usluga trenutačno ne odgovara.", 502); }
  return out({ text: (j.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("") });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const b = await req.json();
    if (b.action === "status") return out({ ai: !!Deno.env.get("ANTHROPIC_API_KEY"), mail: mailOn() });
    if (b.action === "register") return await register(req, b);
    if (b.action === "google") return await google(req, b);
    if (b.action === "erase") return await erase(req, b);
    if (b.action === "reset") return await reset(req, b);
    if (b.action === "predlozak") return await predlozak(req, b);
    if (b.action === "mail") return await mail(req, b);
    if (b.action === "anketa") return await anketa(req, b);
    if (b.action === "ai") return await ai(req, b);
    return bad("Nepoznata radnja.");
  } catch (e) { console.error(e); return bad("Nešto nije uspjelo. Pokušajte ponovno.", 500); }
});
