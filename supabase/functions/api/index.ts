// FAZOS KOMPAS: registracija, prijava Googleom, brisanje računa, lozinke i mail za prijavu, uputnice, prilozi obavijesti, obavijesti na uređaje, e-mail, ankete i AI.
// Provjera prijave radi se ovdje jer registracija mora raditi i bez prijave.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { mailOn, sendMail, welcomeOf } from "./mail.ts";
import { pushKey, pushSend } from "./push.ts";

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
// kod za potvrdu službene adrese nastavnika; u bazi stoji samo otisak
const otisak = async (uid: string, kod: string) => { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${uid}|${kod}`)))].map((x) => x.toString(16).padStart(2, "0")).join(""); };
async function posaljiKod(uid: string): Promise<{ ok: boolean; bez?: boolean; m?: string }> {
  const kod = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000), { data: to, error } = await admin.rpc("ocj_kod", { u: uid, otisak: await otisak(uid, kod) });
  if (error) return { ok: false, m: error.code === "P0001" ? error.message : "Kod nije poslan. Pokušajte ponovno." };
  if (!to) return { ok: true };
  const err = mailOn() ? await sendMail(to, `${kod} je vaš kod za FAZOS KOMPAS`, "Potvrdite službeni e-mail", `Vaš kod je ${kod}\n\nUpišite ga na stranici na kojoj ste se registrirali kao nastavnik. Vrijedi 30 minuta. Nakon potvrde administrator odobrava pristup vašim kolegijima.\n\nAko se niste registrirali vi, zanemarite ovu poruku i nikome ne dajte kod.`, "Poruku ste dobili jer se netko registrirao ovom adresom kao nastavnik.", false) : "x";
  if (!err) return { ok: true };
  await admin.rpc("ocj_bez_koda", { u: uid }); return { ok: true, bez: true };
}
async function kod(req: Request, b: any) {
  const { data } = await admin.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "")), u = data?.user; if (!u) return bad("Prijavite se ponovno.", 401);
  if (b.kod === undefined) { const r = await posaljiKod(u.id); return r.ok ? out({ ok: true, bez: !!r.bez }) : bad(r.m!, 429); }
  const { data: ok, error } = await admin.rpc("ocj_kod_potvrdi", { u: u.id, otisak: await otisak(u.id, s(b.kod, 10)) });
  return error ? bad(error.code === "P0001" ? error.message : "Provjera nije uspjela. Pokušajte ponovno.") : out({ ok: ok === true });
}
const secret = () => [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");

async function google(req: Request, b: any) {
  const g = await googleUser(req);
  if (!g) return bad("Prijava Googleom nije uspjela. Pokušajte ponovno.", 401);
  // nastavnici ulaze samo službenim e-mailom i lozinkom
  if ((await admin.rpc("ocj_nastavnik", { u: g.u.id })).data === true) return bad("Nastavnici se prijavljuju službenim e-mailom i lozinkom. Prijava Googleom za njih nije dostupna.", 403);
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
  if (b.role === "nastavnik" && b.google === true) return bad("Nastavnici se registriraju službenim e-mailom i lozinkom, bez Googlea.");
  const g = b.google === true ? await googleUser(req) : null;
  if (b.google === true && !g) return bad("Prijava Googleom je istekla. Pokušajte ponovno.", 401);
  const role = s(b.role, 20), email = g ? g.mail : s(b.email, 160).toLowerCase(), password = String(b.password ?? ""), name = s(b.name, 100).replace(/\s+/g, " ");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad("E-mail adresa nije ispravna.");
  if (!g && (password.length < 8 || password.length > 72)) return bad("Lozinka mora imati od 8 do 72 znaka.");
  if (name.length < 3) return bad("Upišite ime i prezime.");
  const { data: free, error: busy } = await admin.rpc("kompas_can_register");
  if (busy) { console.error("can_register", busy.message); return bad("Registracija trenutačno ne radi. Pokušajte kasnije.", 503); }
  if (!free) return bad("Trenutačno je previše registracija na čekanju. Pokušajte kasnije.", 429);
  const p: Record<string, unknown> = { role, name, email, phone: s(b.phone, 30), city: s(b.city, 80), consents: {}, ...(g ? { verified: g.mail } : {}) };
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
    Object.assign(p, { county: s(b.county, 60), program: s(b.program, 80), year: s(b.year, 40), interests: s(b.interests, 300), jmbag: s(b.jmbag, 20), opg: { has: b.opg?.has === true, types: (Array.isArray(b.opg?.types) ? b.opg.types : []).slice(0, 12).map((x: unknown) => s(x, 40)) }, cv: { personal: { first, last: rest.join(" "), email, phone: s(b.phone, 30), city: s(b.city, 80), country: "Hrvatska" } } });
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
  if (role === "nastavnik") await posaljiKod(data.user.id);
  return out(r.data);
}

async function erase(req: Request, b: any) {
  const target = s(b.target, 60);
  // fotografije iz uvezenog dnevnika stoje u mapi administratora koji ga je uvezao
  const { data: tudje } = await admin.rpc("kompas_slike_osobe", { target });
  const { data, error } = await caller(req).rpc("kompas_erase", { target });
  if (error) return bad(error.code === "P0001" ? error.message : "Brisanje nije uspjelo.", 403);
  if (!data) return bad("Račun ne postoji.", 404);
  const { data: files } = await admin.storage.from("slike").list(target, { limit: 1000 });
  if (files?.length) await admin.storage.from("slike").remove(files.map((f: any) => `${target}/${f.name}`));
  if (tudje?.length) await admin.storage.from("slike").remove(tudje);
  const { data: pdfs } = await admin.storage.from("prilozi").list(target, { limit: 1000 });
  if (pdfs?.length) await admin.storage.from("prilozi").remove(pdfs.map((f: any) => `${target}/${f.name}`));
  await sweepUp().catch((e) => console.error("sweep", e?.message));
  const d = await admin.auth.admin.deleteUser(target);
  if (d.error) { console.error("deleteUser", d.error.message); return bad("Podaci su obrisani, ali prijava nije. Pokušajte ponovno."); }
  return out({ ok: true });
}

const chief = async (req: Request) => (await caller(req).rpc("kompas_chief")).data === true;
async function reset(req: Request, b: any) {
  if (!await chief(req)) return bad("Samo glavni administrator može postaviti novu lozinku.", 403);
  const abc = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(12)), target = s(b.target, 60);
  const password = [...r].map((x) => abc[x % abc.length]).join("").replace(/(.{4})(?=.)/g, "$1-");
  const { error } = await admin.auth.admin.updateUserById(target, { password });
  if (error) { console.error("reset", error.message); return bad("Nova lozinka nije postavljena."); }
  // osoba je mora promijeniti pri prvoj prijavi
  await admin.rpc("kompas_tmp", { uid: target, v: true });
  return out({ password });
}

// zamjena privremene lozinke vlastitom; mijenja se u ime prijavljene osobe
async function novaLozinka(req: Request, b: any) {
  const Authorization = req.headers.get("Authorization") ?? "", { data } = await admin.auth.getUser(Authorization.replace(/^Bearer\s+/i, "")), u = data?.user, password = String(b.password ?? "");
  if (!u) return bad("Prijavite se ponovno.", 401);
  if (password.length < 8 || password.length > 72) return bad("Lozinka mora imati od 8 do 72 znaka.");
  const r = await fetch(`${URL_}/auth/v1/user`, { method: "PUT", headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY")!, Authorization, "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
  if (!r.ok) { const j = await r.json().catch(() => null), c = j?.error_code ?? j?.code; if (c !== "same_password" && c !== "weak_password") console.error("password", r.status, c); return bad(c === "same_password" ? "Nova lozinka mora biti drugačija od privremene." : c === "weak_password" ? "Lozinka je preslaba. Odaberite dužu." : "Lozinka nije promijenjena. Pokušajte ponovno."); }
  await admin.rpc("kompas_tmp", { uid: u.id, v: false });
  return out({ ok: true });
}

// ispravak maila za prijavu; račun povezan s Googleom prijavljuje se Google mailom
async function promijeniMail(req: Request, b: any) {
  if (!await chief(req)) return bad("Samo glavni administrator može promijeniti e-mail za prijavu.", 403);
  const email = s(b.email, 160).toLowerCase(), target = s(b.target, 60);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad("E-mail adresa nije ispravna.");
  const { data } = await admin.auth.admin.getUserById(target), u = data?.user;
  if (!u) return bad("Račun ne postoji.", 404);
  if (u.identities?.some((i: any) => i.provider === "google")) return bad("Ova osoba se prijavljuje Googleom, pa se e-mail za prijavu ne može promijeniti.");
  if (String(u.email).toLowerCase() === email) return out({ ok: true, email });
  const { error } = await admin.auth.admin.updateUserById(target, { email, email_confirm: true });
  if (error) { if (/already|exists|registered/i.test(error.message)) return bad("Drugi račun već koristi taj e-mail."); console.error("email", error.message); return bad("E-mail nije promijenjen. Pokušajte ponovno."); }
  return out({ ok: true, email });
}

const from64 = (t: unknown) => { try { return Uint8Array.from(atob(String(t ?? "")), (c) => c.charCodeAt(0)); } catch { return new Uint8Array(); } };
// izdane uputnice: sprema ih administrator pri izradi, a preuzimaju mentor studenta i poslodavac kod kojeg je student
async function sweepUp() {
  const box = admin.storage.from("uputnice");
  for (let offset = 0; offset < 5000; offset += 1000) {
    const { data: l } = await box.list("", { limit: 1000, offset }); if (!l?.length) return;
    const ids = l.map((f: any) => f.name.replace(/\.docx$/, "")), { data: live, error } = await admin.rpc("kompas_zivi", { ids }); if (error) return;
    const dead = ids.filter((i: string) => !live.includes(i)); if (dead.length) await box.remove(dead.map((i: string) => i + ".docx"));
    if (l.length < 1000) return;
  }
}
async function uputnica(req: Request, b: any) {
  const box = admin.storage.from("uputnice"), id = s(b.id, 160);
  if (b.op) {
    const { data } = await caller(req).rpc("kompas_admin"); if (data !== true) return bad("Uputnice izdaje samo administrator.", 403);
    if (b.op === "sweep") { await sweepUp(); return out({ ok: true }); }
    const u = from64(b.data), { data: live } = await admin.rpc("kompas_zivi", { ids: [id] });
    if (!live?.length) return bad("Prijava više ne postoji.", 404);
    if (u[0] !== 0x50 || u[1] !== 0x4b || u.length > 3400000) return bad("Uputnica nije ispravna ili je veća od 3 MB.");
    const { error } = await box.upload(`${id}.docx`, u, { upsert: true, contentType: TPL.docx[2] });
    if (error) { console.error("uputnica", error.message); return bad("Uputnica nije spremljena. Pokušajte ponovno.", 502); }
    const r = await admin.rpc("kompas_uputnica_set", { i: id, day: s(b.day, 10) });
    return r.data === true ? out({ ok: true }) : bad("Uputnica nije spremljena. Pokušajte ponovno.", 502);
  }
  const { data: name } = await caller(req).rpc("kompas_uputnica", { i: id });
  if (!name) return bad("Uputnica još nije izdana ili vam nije dostupna.", 403);
  const { data: f } = await box.download(`${id}.docx`);
  return f ? out({ name, data: to64(new Uint8Array(await f.arrayBuffer())) }) : bad("Uputnica nije pronađena. Javite se koordinatoru prakse.", 404);
}

// slike koje više nijedan zapis ne koristi (poništen uvoz, obrisana prijava)
async function slike(req: Request, b: any) {
  const { data } = await caller(req).rpc("kompas_admin"); if (data !== true) return bad("Nemate dopuštenje za ovu promjenu.", 403);
  const p = (Array.isArray(b.paths) ? b.paths : []).slice(0, 1000).map((x: unknown) => s(x, 200)).filter((x: string) => /^[0-9a-f-]{36}\/[A-Za-z0-9_-]+\.jpg$/.test(x));
  const { data: free } = p.length ? await admin.rpc("kompas_slike_slobodne", { p }) : { data: [] };
  if (free?.length) await admin.storage.from("slike").remove(free);
  return out({ n: free?.length ?? 0 });
}

// obavijest na uređaj: poziva je baza sa svojim ključem kad nastane nova obavijest
const vapid = async (v?: string) => (await admin.rpc("kompas_vapid", v ? { v } : {})).data as string | null;
async function push(b: any) {
  const { data: l } = await admin.rpc("kompas_push_uzmi", { k: s(b.k, 80), ids: (Array.isArray(b.ids) ? b.ids : []).slice(0, 1000) });
  if (!l) return bad("Nedopušteno.", 403);
  await later((async () => {
    try {
      const key = await pushKey(vapid), dead: string[] = [];
      for (let i = 0; i < l.length; i += 25) await Promise.all(l.slice(i, i + 25).map(async (x: any) => { const r = await pushSend(key, x, JSON.stringify(x.m)).catch((e) => { console.error("push", e?.message); return 0; }); if (r === 404 || r === 410) dead.push(x.e); else if (r > 299) console.error("push", r, new URL(x.e).host); }));
      if (dead.length) await admin.rpc("kompas_push_mrtvi", { l: dead });
    } catch (e: any) { console.error("push", e?.message); }
  })());
  return out({ n: l.length });
}

// PDF uz obavijest: sprema ga autor, a otvara ga samo onaj kome je obavijest namijenjena
async function prilog(req: Request, b: any) {
  const box = admin.storage.from("prilozi"), me = caller(req);
  if (b.op) {
    const { data: smije } = await me.rpc("kompas_objavljuje"); if (smije !== true) return bad("Nemate dopuštenje za ovu promjenu.", 403);
    if (b.op === "save") {
      const u = from64(b.data), { data } = await admin.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, ""));
      if (!data?.user) return bad("Prijavite se ponovno.", 401);
      if (String.fromCharCode(...u.subarray(0, 4)) !== "%PDF" || u.length > 4000000) return bad("Prilog mora biti PDF do 4 MB.");
      const path = `${data.user.id}/${secret().slice(0, 24)}.pdf`, { error } = await box.upload(path, u, { upsert: false, contentType: "application/pdf" });
      if (error) { console.error("prilog", error.message); return bad("Prilog nije spremljen. Pokušajte ponovno.", 502); }
      return out({ path });
    }
    // briše se samo prilog koji više nijedna obavijest ne koristi
    const path = s(b.path, 200), { data: used } = await admin.rpc("kompas_prilog_ima", { p: path });
    if (used === false && /^[0-9a-f-]{36}\/[0-9a-f]{24}\.pdf$/.test(path)) await box.remove([path]);
    return out({ ok: true });
  }
  const { data: path } = await me.rpc("kompas_prilog", { i: s(b.id, 160) });
  if (!path) return bad("Prilog nije dostupan.", 403);
  const { data: f } = await box.download(path);
  return f ? out({ data: to64(new Uint8Array(await f.arrayBuffer())) }) : bad("Prilog nije pronađen.", 404);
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
  const err = await sendMail(to, subject, title, text, undefined, b.proj !== false);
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
  if (t && !await chief(req)) return bad("Potpis i predložak mijenja samo glavni administrator.", 403);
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
    if (b.action === "kod") return await kod(req, b);
    if (b.action === "google") return await google(req, b);
    if (b.action === "erase") return await erase(req, b);
    if (b.action === "reset") return await reset(req, b);
    if (b.action === "lozinka") return await novaLozinka(req, b);
    if (b.action === "email") return await promijeniMail(req, b);
    if (b.action === "uputnica") return await uputnica(req, b);
    if (b.action === "prilog") return await prilog(req, b);
    if (b.action === "slike") return await slike(req, b);
    if (b.action === "push") return await push(b);
    if (b.action === "pushkey") return out({ key: (await pushKey(vapid)).pub });
    if (b.action === "predlozak") return await predlozak(req, b);
    if (b.action === "mail") return await mail(req, b);
    if (b.action === "anketa") return await anketa(req, b);
    if (b.action === "ai") return await ai(req, b);
    return bad("Nepoznata radnja.");
  } catch (e) { console.error(e); return bad("Nešto nije uspjelo. Pokušajte ponovno.", 500); }
});
