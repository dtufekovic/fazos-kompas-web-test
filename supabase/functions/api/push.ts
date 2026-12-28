// Web Push bez vanjskih biblioteka: šifriranje poruke (RFC 8291, aes128gcm) i potpis poslužitelja (RFC 8292, VAPID).
const te = new TextEncoder(), EC = { namedCurve: "P-256" };
const b64u = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64u = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
export type Key = { pub: string; sign: CryptoKey };
let kept: Key | null = null;
// ključ poslužitelja nastaje jednom, pri prvoj upotrebi, i ostaje u bazi dostupnoj samo poslužitelju
export async function pushKey(store: (v?: string) => Promise<string | null>): Promise<Key> {
  if (kept) return kept;
  let v = await store();
  if (!v) { const k = await crypto.subtle.generateKey({ name: "ECDSA", ...EC }, true, ["sign", "verify"]) as CryptoKeyPair; v = await store(JSON.stringify(await crypto.subtle.exportKey("jwk", k.privateKey))); }
  const { x, y, d } = JSON.parse(v!), pub = b64u(cat(new Uint8Array([4]), un64u(x), un64u(y)));
  return kept = { pub, sign: await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x, y, d }, { name: "ECDSA", ...EC }, false, ["sign"]) };
}
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, n * 8));
}
export async function seal(p256dh: string, auth: string, text: string) {
  const ua = un64u(p256dh), my = await crypto.subtle.generateKey({ name: "ECDH", ...EC }, true, ["deriveBits"]) as CryptoKeyPair, me = new Uint8Array(await crypto.subtle.exportKey("raw", my.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ua, { name: "ECDH", ...EC }, false, []) }, my.privateKey, 256));
  const ikm = await hkdf(un64u(auth), shared, cat(te.encode("WebPush: info\0"), ua, me), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey("raw", await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]), iv = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cek, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), me, ct);
}
export async function pushSend(key: Key, x: { e: string; p: string; a: string }, text: string) {
  const claim = [{ typ: "JWT", alg: "ES256" }, { aud: new URL(x.e).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: "https://fazos-kompas.vercel.app" }].map((o) => b64u(te.encode(JSON.stringify(o)))).join(".");
  const sig = b64u(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key.sign, te.encode(claim))));
  const r = await fetch(x.e, { method: "POST", headers: { TTL: "86400", Urgency: "normal", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: `vapid t=${claim}.${sig}, k=${key.pub}` }, body: await seal(x.p, x.a, text) });
  await r.body?.cancel(); return r.status;
}
