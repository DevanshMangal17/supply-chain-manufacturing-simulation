import { DEPT } from './config.js'
// Theory of Constraints: name the one thing limiting throughput this morning.
export function findConstraint(s) {
  const r = s.history.at(-1)
  if (!r) return 'packaging'
  const c = {
    cash: s.cash < 95 ? (95 - s.cash) * 1.1 + 12 : 0,
    etp: Math.max(0, r.tankPct - 62) * 1.3 + Math.max(0, r.cod - 232) * 1.2,
    stores: r.starveRM * 3 + Math.max(0, 1.5 - r.tts) * 45,
    quality: Math.max(0, s.hold + s.labq - 11) * 2.4,
    people: Math.max(0, s.fatigue - 42) * 1.8,
    packaging: Math.max(0, r.demand * 1.05 + s.backlog * 0.5 - r.packCap) * (r.packCap <= r.blendCap ? 2.2 : 0.8),
    processing: Math.max(0, r.demand * 1.05 + s.backlog * 0.5 - r.blendCap) * (r.blendCap < r.packCap ? 2.2 : 0.8),
  }
  const [k, v] = Object.entries(c).sort((a, b) => b[1] - a[1])[0]
  return v > 6 ? k : 'steady'
}
const f0 = (x) => Math.round(x)
// Huddle lines are built from yesterday's settled numbers. Nothing is scripted.
export function transcript(s, news = [], shock) {
  const r = s.history.at(-1), q = s.history.at(-2)
  const L = []
  if (!r) {
    return [
      { d: 'processing', t: 'Blenders are at 78% health. Four of six run variants, 96 changeovers a month.' },
      { d: 'packaging', t: 'Two lines, about 64 t a day at rated speed. We are the tightest stage.' },
      { d: 'quality', t: 'First pass yield is near 95%. 4 t on hold.' },
      { d: 'etp', t: 'Tank is low today. COD runs near 205 against a 250 limit.' },
      { d: 'stores', t: 'Cash opens at ₹190 L. Resin on the racks covers about two days.' },
    ].map((l) => ({ ...l, who: DEPT[l.d].short }))
  }
  if (shock) L.push({ d: 'admin', t: `${shock.title}. ${shock.brief}`, hot: true })
  for (const n of news) L.push({ d: n.dept, t: n.msg, hot: true, cause: n.tag })
  L.push({ d: 'packaging', t: `Shipped ${f0(r.shipped)} t against ${f0(r.demand)} t. OTIF ${f0(r.otif)}%${s.backlog > 3 ? `, backlog ${f0(s.backlog)} t` : ''}.` })
  if (r.throttle > 2) L.push({ d: 'processing', t: `Lost ${f0(r.throttle)} t because the ETP had no headroom.`, hot: true })
  else if (r.starveRM > 2) L.push({ d: 'processing', t: `Lost ${f0(r.starveRM)} t waiting for material.`, hot: true })
  else L.push({ d: 'processing', t: `Blended ${f0(r.blended)} t. OEE ${f0(r.oeeProc)}%, ${r.coHours.toFixed(1)} h on changeovers.` })
  if (s.hold > 9 || s.labq > 6) L.push({ d: 'quality', t: `${f0(s.hold)} t on hold and ${f0(s.labq)} t in the lab queue. Yield ${r.fpy.toFixed(1)}%.`, hot: s.hold > 18 })
  else if (!q || Math.abs(r.fpy - q.fpy) > 0.35) L.push({ d: 'quality', t: `First pass yield ${r.fpy.toFixed(1)}%${q ? `, ${r.fpy > q.fpy ? 'up' : 'down'} ${Math.abs(r.fpy - q.fpy).toFixed(1)} points` : ''}.` })
  if (r.breach) L.push({ d: 'etp', t: `Outlet COD hit ${f0(r.cod)}. That is a breach. Compliance is ${f0(s.compliance)}.`, hot: true })
  else if (r.tankPct > 55 || r.cod > 228) L.push({ d: 'etp', t: `Tank ${f0(r.tankPct)}% full, COD ${f0(r.cod)}. I need lighter washdown.` })
  if (r.inspection) L.push({ d: 'etp', t: r.inspection === 'cleared' ? 'The board took samples. We cleared.' : 'The board took samples. We failed and the fine is booked.', hot: true })
  if (s.frozen) L.push({ d: 'procurement', t: 'Suppliers want payment in advance. Lead time is two days longer.', hot: true })
  else if (r.tts < 1.8) L.push({ d: 'procurement', t: `Stock survives ${r.tts.toFixed(1)} days. Next receipt lands in ${r.ttr}.` })
  if (s.cash < 110) L.push({ d: 'stores', t: `Cash closed at ₹${f0(s.cash)} L. I am choosing whom to pay.`, hot: s.cash < 60 })
  if (s.fatigue > 42) L.push({ d: 'admin', t: `Fatigue index is ${f0(s.fatigue)}. People are making small mistakes.` })
  return L.slice(0, 7).map((l) => ({ ...l, who: DEPT[l.d].short }))
}
