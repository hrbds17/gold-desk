// GET /api/candles?tf=15m
// Bougies XAUUSD normalisées. La source est isolée ici : pour en changer, il suffit de réécrire fetchBars().
const LIMITS = { "1m": 300, "3m": 300, "5m": 288, "15m": 192, "30m": 192, "1h": 168, "4h": 180, "1d": 500 };
// La source ne fournit pas le M3 : on le reconstruit en regroupant les bougies M1 par trois.
const FROM = { "3m": { base: "1m", ms: 180000 } };
const SYMBOL = "XAUUSD";

async function fetchBars(tf) {
  const url = "https://biquote.io/api/" + SYMBOL + "/ohlc?interval=" + (FROM[tf] ? FROM[tf].base : tf) + "&limit=" + LIMITS[tf];
  const r = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("source " + r.status);
  const j = await r.json();
  return Array.isArray(j) ? j : j && Array.isArray(j.bars) ? j.bars : [];
}

function normalize(bars) {
  return bars
    .map((b) => ({ t: Date.parse(b.openTime), o: +b.open, h: +b.high, l: +b.low, c: +b.close, open: !!b.isOpen }))
    .filter((c) => [c.t, c.o, c.h, c.l, c.c].every(Number.isFinite))
    .sort((a, b) => a.t - b.t);
}

function aggregate(candles, ms) {
  const out = [];
  for (const c of candles) {
    const t = Math.floor(c.t / ms) * ms, last = out[out.length - 1];
    if (last && last.t === t) { last.h = Math.max(last.h, c.h); last.l = Math.min(last.l, c.l); last.c = c.c; last.n++; last.open = last.open || c.open; }
    else out.push({ t, o: c.o, h: c.h, l: c.l, c: c.c, open: c.open, n: 1, first: c.t });
  }
  // un groupe entamé en cours de route (première bougie manquante) fausserait l'ouverture : on l'écarte
  return out.filter((g, i) => !(i === 0 && g.first !== g.t)).map((g) => ({ t: g.t, o: g.o, h: g.h, l: g.l, c: g.c, open: g.open }));
}

module.exports = async function handler(req, res) {
  const tf = String((req.query && req.query.tf) || "15m");
  if (!LIMITS[tf]) return res.status(400).json({ error: "tf invalide" });
  try {
    let candles = normalize(await fetchBars(tf));
    if (FROM[tf]) candles = aggregate(candles, FROM[tf].ms);
    if (!candles.length) return res.status(502).json({ error: "La source de prix n'a renvoyé aucune bougie." });
    res.setHeader("Cache-Control", "s-maxage=15, stale-while-revalidate=30");
    res.status(200).json({ source: "biquote.io", symbol: SYMBOL, interval: tf, fetchedAt: Date.now(), candles });
  } catch (e) {
    res.status(502).json({ error: "Source de prix injoignable (" + (e && e.message ? e.message : "erreur") + ")." });
  }
};
module.exports.normalize = normalize;
module.exports.aggregate = aggregate;
