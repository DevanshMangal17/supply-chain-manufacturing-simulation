// Pure game reducer. One handler per phase, composed below. No randomness, no clocks:
// the same config and log always rebuild the same game.
import { initState, advance, applyFx, fireLater, landing, clone, project, comparePaths, finalScore } from '../sim/engine.js'
import { buildSchedule } from '../sim/schedule.js'
import { CARD } from '../sim/content/index.js'
import { STANCES } from '../sim/content/huddle.js'
import { findConstraint, transcript } from '../sim/constraint.js'
import { support } from '../sim/finance.js'
import { P } from '../sim/config.js'
import { leverIndex } from '../sim/levers.js'

export function newGame(config) {
  const g = { config, schedule: buildSchedule(config), s: initState(config), log: [], phase: 'huddle', stamps: [], minutes: [], chosen: {} }
  return beginDay(g)
}

function beginDay(g0) {
  const g = { ...g0, s: clone(g0.s), chosen: {}, stance: null, capex: null, phase: 'huddle', stamps: [] }
  const plan = g.schedule[g.s.day]
  const news = fireLater(g.s)
  let shock = null
  if (plan.shock) {
    shock = CARD[plan.shock.id]
    applyFx(g.s, shock.hit, { sev: plan.shock.sev, tag: shock.title })
  }
  g.constraint = findConstraint(g.s)
  const lines = transcript(g.s, news, shock)
  g.minutes = [...g.minutes, { day: g.s.day, constraint: g.constraint, lines }]
  g.queue = [...(plan.shock ? [plan.shock.id] : []), ...plan.cards]
  g.sev = plan.shock?.sev ?? 1
  g.board = plan.board
  return g
}
const logIt = (g, e) => [...g.log, { day: g.s.day, ...e }]

const huddle = {
  stance(g, { i }) {
    if (g.phase !== 'huddle') return g
    const opt = STANCES[g.constraint][i]
    const s = clone(g.s)
    applyFx(s, opt.fx, { scale: landing(s, opt), tag: opt.label })
    const minutes = g.minutes.map((m) => (m.day === g.s.day ? { ...m, stance: opt.label } : m))
    return { ...g, s, stance: i, phase: 'decide', minutes, log: logIt(g, { type: 'stance', key: g.constraint, i, label: opt.label }) }
  },
}
const decide = {
  choose(g, { card, i }) {
    if (g.phase !== 'decide' || g.chosen[card] !== undefined || !g.queue.includes(card)) return g
    const c = CARD[card], opt = c.opts[i]
    const s = clone(g.s)
    applyFx(s, opt.fx, { scale: landing(s, opt), tag: opt.label })
    const minutes = g.minutes.map((m) => (m.day === g.s.day ? { ...m, calls: [...(m.calls || []), `${c.title}: ${opt.label}`] } : m))
    return { ...g, s, minutes, chosen: { ...g.chosen, [card]: i }, log: logIt(g, { type: 'choose', key: card, i, label: opt.label, title: c.title }) }
  },
  lever(g, { id, v }) {
    if (g.phase !== 'decide' && g.phase !== 'huddle') return g
    if (g.s.levers[id] === v || leverIndex[id].dept !== g.config.role) return g
    const s = clone(g.s)
    s.levers[id] = v
    // Several clicks on one day collapse into the final setting
    const log = g.log.filter((e) => !(e.type === 'lever' && e.day === g.s.day && e.key === id))
    return { ...g, s, log: [...log, { day: g.s.day, type: 'lever', key: id, i: v, label: leverIndex[id].opts[v].label, title: leverIndex[id].label }] }
  },
  toBoard(g) { return g.phase === 'decide' ? { ...g, phase: 'capex' } : g },
}
const capex = {
  pitch(g, { id, angle }) {
    if (g.phase !== 'capex' || g.capex || g.s.projects.some((p) => p.id === id)) return g
    const v = support(g.s, id, angle)
    const s = clone(g.s)
    if (v.ok) {
      s.cash -= v.down
      s.spend.push({ label: 'CapEx down payment', amt: -v.down, capex: true })
      s.capexLeft -= v.cost
      s.boardBoost = 0
      s.projects.push({ id, day: s.day, live: s.day + P.capexLead, cost: v.cost })
      for (const d of [v.dept]) if (d !== s.role) s.trust[d] = Math.min(100, s.trust[d] + 6)
    } else s.boardBoost += 5
    return { ...g, s, capex: { id, angle, ok: v.ok, total: v.total, block: v.block, name: v.name }, stamps: [{ kind: v.ok ? 'ok' : 'bad', text: v.ok ? 'CapEx Approved' : 'CapEx Declined' }], log: logIt(g, { type: 'pitch', key: id, angle, i: 0, label: v.ok ? 'Approved' : 'Declined', title: v.name }) }
  },
}
const settle = {
  run(g) {
    if (!['decide', 'capex'].includes(g.phase) || g.queue.some((q) => g.chosen[q] === undefined)) return g
    const s = advance(g.s)
    const r = s.history.at(-1), prev = s.history.at(-2)
    const stamps = []
    if (r.inspection) stamps.push(r.inspection === 'cleared' ? { kind: 'ok', text: 'Inspection Cleared' } : { kind: 'bad', text: 'Inspection Failed' })
    if (r.breach) stamps.push({ kind: 'bad', text: 'Discharge Breach' })
    if (r.otif < 70 && (!prev || prev.otif >= 70)) stamps.push({ kind: 'bad', text: 'SLA Breached' })
    if (s.frozen && !g.s.frozen) stamps.push({ kind: 'bad', text: 'Credit Frozen' })
    if (g.s.hold > 14 && s.hold < 8) stamps.push({ kind: 'ok', text: 'Batches Cleared' })
    if (r.otif >= 95 && (!prev || prev.otif < 95)) stamps.push({ kind: 'ok', text: 'OTIF On Target' })
    for (const p of s.projects) if (p.live === s.day) stamps.push({ kind: 'ok', text: 'Project Live' })
    if (s.over?.type === 'cash') stamps.unshift({ kind: 'bad', text: 'Cash-out' })
    return { ...g, s, phase: 'settle', stamps }
  },
  next(g) { return g.phase !== 'settle' ? g : g.s.over ? { ...g, phase: 'report' } : beginDay(g) },
}
const HANDLERS = { ...huddle, ...decide, ...capex, ...settle }
export const gameReducer = (g, a) => (a.type === 'new' ? newGame(a.config) : a.type === 'load' ? a.game : HANDLERS[a.type] ? HANDLERS[a.type](g, a) : g)

// Rebuild a run from its decision log. `swap` replaces or drops one entry for counterfactuals.
// Missing entries fall back to the middle option, so a changed run can always be finished.
export function replay(config, log, { swap, until = config.days } = {}) {
  let g = newGame(config)
  const byDay = {}
  log.forEach((e, idx) => {
    if (swap?.idx === idx && swap.drop) return
    ;(byDay[e.day] ||= []).push(swap?.idx === idx ? { ...e, i: swap.i } : e)
  })
  for (;;) {
    const E = byDay[g.s.day] || []
    for (const e of E) if (e.type === 'lever') g = gameReducer(g, { type: 'lever', id: e.key, v: e.i })
    g = gameReducer(g, { type: 'stance', i: E.find((e) => e.type === 'stance')?.i ?? 1 })
    for (const q of g.queue) g = gameReducer(g, { type: 'choose', card: q, i: E.find((e) => e.type === 'choose' && e.key === q)?.i ?? 1 })
    const pit = E.find((e) => e.type === 'pitch')
    if (pit) g = gameReducer(gameReducer(g, { type: 'toBoard' }), { type: 'pitch', id: pit.key, angle: pit.angle })
    g = gameReducer(g, { type: 'run' })
    if (g.s.over || g.s.day > until) return g
    g = gameReducer(g, { type: 'next' })
  }
}
export { project, comparePaths, finalScore, landing, applyFx }
