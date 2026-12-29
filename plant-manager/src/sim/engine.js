import { P, DEPTS, FAIL } from './config.js'
import { EDGES } from './causal.js'
import { defaultLevers } from './levers.js'
import { effective } from './params.js'
import * as st from './stages/index.js'
import { pillars, composite, deptIndex } from './scoring.js'
import { rand } from './rng.js'

const clone = (o) => structuredClone(o)
const { clamp } = st

export function initState({ role, seed, days }) {
  const s = {
    role, seed: String(seed), days, day: 1,
    rm: 200, dock: 0, rmDefect: 0.8, dockDefect: 1.6, wip: 42, labq: 0, hold: 4, fg: 92, backlog: 0, ema: P.demand,
    pipeline: [2, 3, 4].map((d, i) => ({ id: `i${i}`, qty: i ? 62 : 90, eta: d, defect: 1.6, ppv: 0 })),
    ar: Array.from({ length: P.dso }, (_, i) => ({ due: i + 1, amt: 86 })),
    ap: Array.from({ length: P.payTerms }, (_, i) => ({ due: i + 1, amt: 68 })),
    cash: P.startCash, tank: 48, compliance: 80, accuracy: 96.5, goodwill: 72, frozen: false, fatigue: 22,
    health: { proc: 78, pack: 76, etp: 77 },
    trust: Object.fromEntries(DEPTS.map((d) => [d, d === role ? 100 : 58])),
    levers: defaultLevers(), mods: [], later: [], projects: [], capexLeft: P.capexBudget, boardBoost: 0,
    spend: [], history: [], over: null, alarms: [], ppvPct: 0,
  }
  return s
}

// Applying an option. `asks` means the option relies on another team: gains scale with their trust.
export const landing = (s, opt) => (opt.asks ? clamp(0.45 + s.trust[opt.asks] / 110, 0.45, 1.15) : 1)
const GOOD_UP = new Set(['rm', 'fg', 'goodwill', 'compliance', 'accuracy', 'proc', 'pack', 'etp'])

export function applyFx(s, fx, { scale = 1, tag = '', sev = 1 } = {}) {
  if (!fx) return s
  const gain = (k, v) => (GOOD_UP.has(k) ? v > 0 : v < 0) ? v * scale : v * sev
  for (const k in fx) {
    const v = fx[k]
    if (k === 'cash') { const a = v < 0 ? v * sev : v * scale; s.cash += a; s.spend.push({ label: tag || 'Decision', amt: a }) }
    else if (k === 'm') for (const [key, val, days] of v) s.mods.push({ k: key, v: val * (scale !== 1 ? scale : sev), from: s.day, until: s.day + days - 1, tag })
    else if (k === 't') for (const d in v) { if (d !== s.role) s.trust[d] = clamp(s.trust[d] + v[d]) }
    else if (k === 'later') for (const l of [].concat(v)) s.later.push({ day: s.day + l.in, fx: l.fx, msg: l.msg, p: l.p ?? 1, dept: l.dept, tag })
    else if (k === 'proc' || k === 'pack' || k === 'etp') s.health[k] = clamp(s.health[k] + gain(k, v))
    else if (k === 'boardBoost') s.boardBoost += v
    else if (['fatigue', 'compliance', 'accuracy', 'goodwill'].includes(k)) s[k] = clamp(s[k] + gain(k, v))
    else s[k] = Math.max(0, (s[k] ?? 0) + gain(k, v))
  }
  return s
}

// Delayed consequences fall due at the start of a day.
export function fireLater(s) {
  const out = []
  const due = s.later.filter((l) => l.day <= s.day)
  s.later = s.later.filter((l) => l.day > s.day)
  for (const l of due) {
    if (l.p < 1 && rand(s.seed, s.day, l.tag, 'later') >= l.p) continue
    applyFx(s, l.fx, { tag: l.tag })
    if (l.msg) out.push({ dept: l.dept || 'admin', msg: l.msg, tag: l.tag })
  }
  return out
}

// Runs one production day. Pure: returns a new state with the day's results appended.
export function advance(prev, { calm = false } = {}) {
  const s = clone(prev)
  if (calm) s.later = s.later.filter((l) => l.p >= 1)
  if (calm && s.later.some((l) => l.day <= s.day)) fireLater(s)
  s.alarms = []
  const p = effective(s)
  const r = { day: s.day }
  const flow = [{ label: 'Opening cash', amt: 0, open: true }]
  const costs = {}
  const acts = {}
  const spent = s.spend.reduce((a, x) => a + x.amt, 0)
  const opening = s.cash - spent
  const c = {
    s, p, r, calm,
    get cash() { return s.cash },
    act: (id, v) => { acts[id] = clamp(v, -1, 1) },
    cost: (label, amt) => { s.cash -= amt; costs[label] = (costs[label] || 0) + amt; flow.push({ label, amt: -amt }) },
    pay: (label, amt) => { s.cash -= amt; flow.push({ label, amt: -amt }) },
    receive: (label, amt) => { s.cash += amt; flow.push({ label, amt }) },
    alarm: (dept, level, msg, kind) => s.alarms.push({ dept, level, msg, kind }),
  }
  // Production plan: demand, backlog recovery and a 1.6 day finished goods target
  const fgGap = s.ema * 1.6 - s.fg - s.labq
  r.packPlan = clamp(s.ema * 1.04 + s.backlog * 0.6 + fgGap * 0.5, 0, 140)
  r.plan = clamp(r.packPlan * 1.03 + (55 - s.wip) * 0.4, 0, 140)
  const pw = p.power * (1 - p.dgCover)
  c.etpCapacity = Math.max(15, p.etpCap * (0.5 + 0.5 * clamp(s.health.etp / 78, 0, 1.12)) * (1 - pw * 0.03))

  st.receiving(c); st.processing(c); st.packaging(c); st.quality(c); st.etp(c)
  st.dispatch(c); st.finance(c); st.people(c); st.replenish(c)

  const oneOff = -s.spend.reduce((a, x) => a + Math.min(0, x.capex ? 0 : x.amt), 0)
  const material = (r.shipped + r.waste + r.scrapT * (1 - P.scrapRecovery)) * P.materialValue * (1 + p.ppv / 100)
  const opex = Object.values(costs).reduce((a, b) => a + b, 0)
  r.costs = { Material: material, ...costs, 'Decision spend': oneOff }
  r.ebit = r.revenue - material - opex - oneOff
  s.costRoll = (s.costRoll ?? 134.5) * 0.7 + 0.3 * ((material + opex + oneOff) / Math.max(25, r.shipped)) * 100
  r.costKg = s.costRoll
  s.ppvPct = s.ppvPct * 0.7 + p.ppv * 0.3
  r.ppvPct = s.ppvPct
  r.opening = opening
  r.closing = s.cash
  r.flow = [flow[0], ...s.spend.map((x) => ({ label: x.label, amt: x.amt, decision: true })), ...flow.slice(1)]
  r.acts = acts
  Object.assign(r, { rm: s.rm, wip: s.wip, fg: s.fg, compliance: s.compliance, goodwill: s.goodwill, fatigue: s.fatigue, accuracy: s.accuracy, cash: s.cash, hProc: s.health.proc, hPack: s.health.pack, hEtp: s.health.etp })
  r.pillars = pillars(s, r)
  r.score = composite(r.pillars)
  r.dept = deptIndex(s, r)
  s.spend = []

  // Chronic pain caused by the player's own department wears down trust
  for (const e of EDGES) if (e.from === s.role && acts[e.id] > 0.35 && e.to !== s.role) s.trust[e.to] = clamp(s.trust[e.to] - acts[e.id] * 1.4)
  for (const d of DEPTS) if (d !== s.role) s.trust[d] = clamp(s.trust[d] + (56 - s.trust[d]) * 0.02)

  if (!calm) addAlarms(s, r)
  s.mods = s.mods.filter((m) => m.until > s.day)
  s.history = calm ? [r] : [...s.history, r]
  s.day += 1
  if (!calm) checkOver(s)
  return s
}

function addAlarms(s, r) {
  const a = (dept, level, msg, kind) => s.alarms.push({ dept, level, msg, kind })
  if (r.starveRM > 3) a('stores', 'crit', `Stockout: blenders short by ${r.starveRM.toFixed(0)} t`, 'stock')
  else if (r.tts < 1.6) a('stores', 'warn', `Raw material covers ${r.tts.toFixed(1)} days`, 'stock')
  if (s.dock > 45) a('stores', 'warn', `${s.dock.toFixed(0)} t waiting at the dock`, 'queue')
  if (r.throttle > 3) a('processing', 'crit', `ETP headroom capped blending by ${r.throttle.toFixed(0)} t`, 'queue')
  if (r.blocked > 3) a('processing', 'warn', `WIP full, blending cut by ${r.blocked.toFixed(0)} t`, 'queue')
  if (r.starveWIP > 3) a('packaging', 'warn', `Lines starved of ${r.starveWIP.toFixed(0)} t`, 'queue')
  if (s.hold > 14) a('quality', 'warn', `${s.hold.toFixed(0)} t on hold`, 'hold')
  if (s.labq > 8) a('quality', 'warn', `${s.labq.toFixed(0)} t waiting for the lab`, 'queue')
  if (r.tankPct > 80) a('etp', 'warn', `Holding tank ${r.tankPct.toFixed(0)}% full`, 'queue')
  if (s.fatigue > 48) a('admin', 'warn', `Crew fatigue ${s.fatigue.toFixed(0)} of 100`, 'people')
  if (s.goodwill < 48 && !s.frozen) a('procurement', 'warn', `Supplier goodwill ${s.goodwill.toFixed(0)}, freeze at 35`, 'credit')
  if (s.cash < 70) a('stores', s.cash < 30 ? 'crit' : 'warn', `Cash ₹${s.cash.toFixed(0)} L`, 'cash')
}

function checkOver(s) {
  const last = s.history.slice(-5)
  const otif5 = last.reduce((a, x) => a + x.otif, 0) / last.length
  if (s.cash <= FAIL.cash) s.over = { type: 'cash', title: 'Cash-out', msg: `Cash closed at ₹${s.cash.toFixed(0)} L. Payroll cannot clear.` }
  else if (s.compliance < FAIL.compliance) s.over = { type: 'shutdown', title: 'Regulatory shutdown', msg: `Compliance index fell to ${s.compliance.toFixed(0)}. The board sealed the discharge line.` }
  else if (last.length === 5 && otif5 < FAIL.otif5 * 100) s.over = { type: 'sla', title: 'SLA breach', msg: `Five-day OTIF averaged ${otif5.toFixed(0)}%. Key accounts invoked the exit clause.` }
  else if (s.day > s.days) s.over = { type: 'done', title: 'Run complete', msg: `${s.days} days closed without a failure trigger.` }
}

export function finalScore(s) {
  if (!s.history.length) return 0
  const all = s.history.reduce((a, x) => a + x.score, 0) / s.history.length
  const last = s.history.slice(-5)
  const tail = last.reduce((a, x) => a + x.score, 0) / last.length
  const base = all * 0.5 + tail * 0.5
  // A failed run is scored on the share of days survived
  return s.over && s.over.type !== 'done' ? base * (0.35 + 0.4 * (s.history.length / s.days)) : base
}

// Preview: run the same engine forward with and without the option, no random shocks.
export function project(s, n = 3) {
  let x = clone(s)
  const out = []
  for (let i = 0; i < n; i++) { x = advance(x, { calm: true }); out.push(x.history[0]) }
  return out
}
export function comparePaths(a, b) {
  const dept = {}
  for (const d of DEPTS) dept[d] = b.reduce((t, r, i) => t + r.dept[d] - a[i].dept[d], 0) / a.length
  const edges = {}
  for (const e of EDGES) edges[e.id] = b.reduce((t, r, i) => t + (r.acts[e.id] || 0) - (a[i].acts[e.id] || 0), 0) / a.length
  const n = a.length - 1
  return { dept, edges, cash: b[n].cash - a[n].cash, shipped: b.reduce((t, r, i) => t + r.shipped - a[i].shipped, 0), cod: b[n].cod - a[n].cod, fpy: b.reduce((t, r, i) => t + r.fpy - a[i].fpy, 0) / a.length }
}
export { clone }
