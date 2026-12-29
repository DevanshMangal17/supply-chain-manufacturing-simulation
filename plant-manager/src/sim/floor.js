// Turns plant state into machines and queues for the floor view and the inspector.
import { P } from './config.js'
import { rand } from './rng.js'
const VAR = ['VX-117', 'VX-204', 'VX-231', 'VX-318', 'VX-340', 'VX-402', 'VX-455', 'VX-519']
export function machines(zone, s, r) {
  const down = (dept, i) => s.alarms.some((a) => a.dept === dept && a.kind === 'machine' && a.msg.includes(` ${i} `))
  const j = (k) => (rand(s.seed, s.day, zone, k) - 0.5) * 14
  const U = (v) => Math.round(Math.min(100, Math.max(0, v)))
  if (zone === 'processing') return Array.from({ length: P.blenders }, (_, i) => { const d = down('processing', i + 1); const u = d ? 0 : U((100 * r.blended) / (P.blenders * 22 * P.blendRate) + (i < 2 ? 9 : -3) + j(i)); return { id: i, name: `Blender ${i + 1}`, util: u, down: d, note: d ? 'Down' : i < 2 ? 'GLX 20, dedicated' : `${VAR[Math.floor(rand(s.seed, s.day, 'v', i) * 8)]}${i > 3 ? ', liquid add' : ''}` } })
  if (zone === 'packaging') { const n = s.projects.some((p) => p.id === 'line3' && p.live <= s.day) ? 3 : 2; return Array.from({ length: n }, (_, i) => { const d = down('packaging', i + 1); return { id: i, name: `Line ${i + 1}`, util: d ? 12 : U((100 * r.packed) / (n * 22 * P.packRate) + j(i)), down: d, note: d ? 'Down' : i === 1 ? 'Variants, 25 kg' : 'GLX volume, 25 kg' } }) }
  if (zone === 'etp') return [{ id: 0, name: 'Holding tank', util: U(r.tankPct), note: `${Math.round(s.tank)} of ${P.tankCap} KL`, down: false }, { id: 1, name: 'Aeration', util: U((100 * r.treated) / r.etpCap), note: `${Math.round(r.treated)} of ${Math.round(r.etpCap)} KL a day`, down: s.health.etp < 45 }, { id: 2, name: 'Clarifier outlet', util: U((100 * r.cod) / P.codLimit), note: `COD ${Math.round(r.cod)} of 250`, down: r.breach === 1 }]
  if (zone === 'quality') return [{ id: 0, name: 'Lab benches', util: U((100 * r.tested) / P.labCap), note: `${Math.round(r.tested)} t tested`, down: false }, { id: 1, name: 'Hold cage', util: U((100 * s.hold) / 40), note: `${s.hold.toFixed(0)} t on hold`, down: s.hold > 30 }]
  if (zone === 'stores') return [{ id: 0, name: 'Racks', util: U((100 * s.rm) / 340), note: `${Math.round(s.rm)} t resin and filler`, down: r.starveRM > 3 }, { id: 1, name: 'Dock', util: U(s.dock * 1.1), note: `${Math.round(s.dock)} t waiting`, down: s.dock > 80 }, { id: 2, name: 'Finished goods', util: U((100 * s.fg) / 160), note: `${Math.round(s.fg)} t ready`, down: s.fg < 5 }]
  if (zone === 'procurement') return [{ id: 0, name: 'Inbound orders', util: U(s.pipeline.length * 22), note: `${s.pipeline.length} open, ${Math.round(s.pipeline.reduce((a, o) => a + o.qty, 0))} t`, down: false }, { id: 1, name: 'Supplier goodwill', util: U(s.goodwill), note: s.frozen ? 'Credit frozen' : 'Credit open', down: s.frozen }]
  return [{ id: 0, name: 'Roster strain', util: U(s.fatigue), note: `Fatigue ${Math.round(s.fatigue)} of 100`, down: s.fatigue > 60 }, { id: 1, name: 'Power', util: U(100 - r.powerLost * 9), note: r.powerLost > 0.3 ? `${r.powerLost.toFixed(1)} h lost` : 'Grid stable', down: r.powerLost > 3 }, { id: 2, name: 'Permits', util: U(s.compliance), note: `Compliance ${Math.round(s.compliance)}`, down: s.compliance < 40 }]
}
export function jobs(zone, s, r) {
  const v = (i) => VAR[Math.floor(rand(s.seed, s.day, zone, 'job', i) * 8)]
  const batches = (t, label) => (t < 3 ? [] : [{ n: label(0), q: `${Math.min(5, t).toFixed(0)} t` }, ...(t > 8 ? [{ n: label(1), q: '5 t' }] : []), ...(t > 14 ? [{ n: `${Math.floor((t - 10) / 5)} more batches`, q: `${(t - 10).toFixed(0)} t` }] : [])])
  switch (zone) {
    case 'processing': return batches(r.plan, (i) => (i ? `${v(1)}, after line clearance` : 'GLX 20 campaign'))
    case 'packaging': return batches(s.wip, (i) => (i ? `${v(2)} totes` : 'GLX 20 totes'))
    case 'quality': return [...batches(s.hold, (i) => `${v(i)} retest`), ...(s.labq > 2 ? [{ n: 'Awaiting first test', q: `${s.labq.toFixed(0)} t` }] : [])]
    case 'etp': return [{ n: 'Changeover washdown', q: `${Math.round((r.coHours / 3.5) * P.effluentPerChangeover)} KL` }, { n: 'Process effluent', q: `${Math.round(r.blended * P.effluentPerTonne)} KL` }, ...(r.scrapT > 0.5 ? [{ n: 'Drained rejects', q: `${Math.round(r.scrapT * 4)} KL` }] : [])]
    case 'stores': case 'procurement': return s.pipeline.slice(0, 4).map((o) => ({ n: `Receipt due day ${o.eta}`, q: `${o.qty.toFixed(0)} t` }))
    default: return s.later.length ? [{ n: 'Open follow-ups from earlier calls', q: String(s.later.length) }] : []
  }
}
