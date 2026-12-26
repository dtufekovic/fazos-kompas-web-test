// Znak tvrtke prema njezinoj web adresi. Preglednik posjetitelja ne kontaktira vanjsku uslugu.
const size = b => b.length > 24 && b[0] === 0x89 && b[1] === 0x50 ? b.readUInt32BE(16) : 1;
module.exports = async (req, res) => {
  const d = String(req.query.d || '').toLowerCase();
  if (!/^([a-z0-9-]{1,63}\.){1,4}[a-z]{2,12}$/.test(d)) return res.status(400).end();
  const bare = d.replace(/^www\./, ''), got = await Promise.all([`http://${bare}`, `https://www.${bare}`, `https://${bare}`].map(async url => {
    try {
      const r = await fetch(`https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(url)}&size=128`, { signal: AbortSignal.timeout(5000) });
      if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) return null;
      const b = Buffer.from(await r.arrayBuffer()); return { b, t: r.headers.get('content-type'), n: size(b) };
    } catch { return null; }
  }));
  const best = got.filter(Boolean).sort((a, b) => b.n - a.n)[0];
  res.setHeader('Cache-Control', best ? 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=2592000' : 'public, max-age=3600, s-maxage=86400');
  if (!best) return res.status(404).end();
  res.setHeader('Content-Type', best.t); res.setHeader('X-Content-Type-Options', 'nosniff'); res.status(200).send(best.b);
};
