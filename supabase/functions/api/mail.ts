// Slanje e-maila. Adresa i lozinka stoje samo u tajnama projekta: SMTP_USER, SMTP_PASS (po potrebi SMTP_HOST, MAIL_FROM, SITE_URL).
import nodemailer from "npm:nodemailer@6.9.16";

const env = (k: string) => (Deno.env.get(k) ?? "").trim();
export const mailOn = () => !!env("SMTP_USER") && !!env("SMTP_PASS");
const site = () => env("SITE_URL") || "https://fazos-kompas.vercel.app";
const hx = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mailHtml = (title: string, text: string) => `<!doctype html><html lang="hr"><body style="margin:0;background:#f3f6f1;padding:24px 12px;font-family:Segoe UI,Arial,sans-serif;color:#17251d"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden"><tr><td style="background:#063c25;padding:22px 28px;color:#ffffff"><img src="${site()}/data/icon-192.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:10px"> <span style="font-size:18px;font-weight:700;vertical-align:middle;padding-left:8px">FAZOS KOMPAS</span></td></tr><tr><td style="padding:28px;font-size:16px;line-height:1.6"><h1 style="margin:0 0 16px;font-size:23px;line-height:1.3;color:#063c25">${hx(title)}</h1>${text.split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px">${hx(p.trim()).replace(/\n/g, "<br>")}</p>`).join("")}<p style="margin:24px 0 4px"><a href="${site()}" style="display:inline-block;background:#063c25;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:12px">Otvori FAZOS KOMPAS</a></p></td></tr></table><p style="max-width:560px;margin:14px auto 0;font-size:12.5px;line-height:1.5;color:#5d6b63">Poruku ste dobili jer imate račun na stranici ${hx(site().replace(/^https?:\/\//, ""))}.</p></td></tr></table></body></html>`;
// vraća prazan tekst ako je poruka poslana, inače objašnjenje
export async function sendMail(to: string, subject: string, title: string, text: string): Promise<string> {
  try {
    const box = { user: env("SMTP_USER"), pass: env("SMTP_PASS").replace(/\s/g, "") };
    const tr = nodemailer.createTransport({ host: env("SMTP_HOST") || "smtp.gmail.com", port: 465, secure: true, auth: box, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 });
    await tr.sendMail({ from: { name: "FAZOS KOMPAS", address: env("MAIL_FROM") || box.user }, to, subject, text: `${title}\n\n${text}\n\n${site()}`, html: mailHtml(title, text) });
    return "";
  } catch (e: any) {
    console.error("mail", e?.code, e?.responseCode, e?.message);
    return e?.code === "EAUTH" ? "Poštanski sandučić nije prihvatio lozinku za slanje. Provjerite SMTP_USER i SMTP_PASS." : "E-mail trenutačno nije poslan. Pokušajte ponovno.";
  }
}
