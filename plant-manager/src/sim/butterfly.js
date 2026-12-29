// Butterfly log. For every logged decision the whole run is replayed with that one
// decision changed and every other choice, order and shock held fixed.
import { replay, finalScore } from '../state/gameReducer.js'
import { EDGES, TAGS } from './causal.js'
import { DEPT, DEPTS } from './config.js'
import { CARD } from './content/index.js'
import { STANCES } from './content/huddle.js'

const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)
function measure(g, from, n) {
  const h = g.s.history.slice(from - 1, n)
  const avg = (f) => mean(h.map(f))
  return {
    score: finalScore(g.s), over: g.s.over?.type, days: g.s.history.length,
    otif: avg((x) => x.otif), fpy: avg((x) => x.fpy), cash: g.s.cash, cod: avg((x) => x.cod), compliance: g.s.compliance, cost: avg((x) => x.costKg),
    dept: Object.fromEntries(DEPTS.map((d) => [d, avg((x) => x.dept[d])])),
    edge: Object.fromEntries(EDGES.map((e) => [e.id, avg((x) => x.acts[e.id] || 0)])),
  }
}
export function analyseOne(config, log, actual, idx) {
  const e = log[idx]
  const until = actual.s.history.length
  const swaps = e.type === 'lever' || e.type === 'pitch' ? [{ idx, drop: true }]
    : (e.type === 'stance' ? STANCES[e.key] : CARD[e.key].opts).map((_, i) => i).filter((i) => i !== e.i).map((i) => ({ idx, i }))
  if (e.type === 'pitch' && e.label === 'Declined') return null
  const me = measure(actual, e.day, until)
  const alt = swaps.map((swap) => measure(replay(config, log, { swap, until }), e.day, until))
  const d = (k) => me[k] - mean(alt.map((a) => a[k]))
  // KPI gaps are read only from alternatives that ran as long as the real run
  const peers = alt.filter((a) => a.days === me.days)
  const k = (key) => (peers.length ? me[key] - mean(peers.map((a) => a[key])) : 0)
  const END = { cash: 'a cash-out', shutdown: 'a regulatory shutdown', sla: 'an SLA breach' }
  const averted = actual.s.over?.type === 'done' ? alt.filter((a) => END[a.over]).map((a) => `${END[a.over]} on day ${a.days}`) : []
  const dept = Object.fromEntries(DEPTS.map((k) => [k, me.dept[k] - mean((peers.length ? peers : alt).map((a) => a.dept[k]))]))
  const edge = EDGES.map((x) => ({ ...x, delta: me.edge[x.id] - mean((peers.length ? peers : alt).map((a) => a.edge[x.id])) })).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
  const saved = alt.filter((a) => a.over !== actual.s.over?.type || a.days !== me.days).length
  return { ...e, impact: d('score'), averted, otif: k('otif'), fpy: k('fpy'), cash: k('cash'), cod: k('cod'), cost: k('cost'), dept, edges: edge.filter((x) => Math.abs(x.delta) > 0.015).slice(0, 3), altered: saved === alt.length && actual.s.over?.type !== 'done' }
}
export function chain(x) {
  const good = x.impact >= 0
  const depts = Object.entries(x.dept).map(([d, v]) => ({ d, v })).filter((y) => Math.abs(y.v) > 0.4).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3)
  const facts = [
    { l: 'OTIF', v: x.otif, u: ' pts', s: 1.2, f: 1 }, { l: 'First pass yield', v: x.fpy, u: ' pts', s: 0.25, f: 1 }, { l: 'Closing cash', v: x.cash, u: ' L', s: 6, f: 0, pre: '₹' },
    { l: 'Outlet COD', v: x.cod, u: ' mg/L', s: 4, f: 0 }, { l: 'Cost per kg', v: x.cost, u: '', s: 0.6, f: 1, pre: '₹' },
  ].map((y) => ({ ...y, m: Math.abs(y.v) / y.s })).filter((y) => y.m > 0.35).sort((a, b) => b.m - a.m).slice(0, 3)
    .map((y) => `${y.l} ${y.v >= 0 ? '+' : '-'}${y.pre || ''}${Math.abs(y.v).toFixed(y.f)}${y.u}`)
  return { good, facts, depts: depts.map((y) => ({ name: DEPT[y.d].short, v: y.v })), links: x.edges.map((y) => ({ from: DEPT[y.from].short, to: DEPT[y.to].short, effect: TAGS[y.id], more: y.delta > 0 })) }
}
export function top3(rows) {
  // One entry per distinct decision, ranked by absolute effect on the final score
  const seen = new Set()
  return rows.filter(Boolean).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)).filter((r) => { const k = r.type + r.key; if (seen.has(k)) return false; seen.add(k); return true })
}
