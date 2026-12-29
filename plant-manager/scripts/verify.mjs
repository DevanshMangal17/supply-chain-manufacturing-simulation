// Engine checks: determinism, replay fidelity, conservation, content integrity, copy rules.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { play, finalScore } from './bots.mjs'
import { replay, newGame, gameReducer } from '../src/state/gameReducer.js'
import { analyseOne, top3, chain } from '../src/sim/butterfly.js'
import { buildSchedule } from '../src/sim/schedule.js'
import { CARD, ROLE_CARDS, SHOCKS } from '../src/sim/content/index.js'
import { DEPTS, WEIGHTS } from '../src/sim/config.js'
import { EDGES } from '../src/sim/causal.js'
import { appraise } from '../src/sim/finance.js'
import { PROJECTS } from '../src/sim/content/capex.js'
let n = 0
const ok = (name, fn) => { fn(); n++; console.log('ok  ', name) }
const strip = (g) => JSON.stringify([g.s.history.map((h) => [h.score, h.cash, h.otif]), g.s.over])

ok('same seed and choices give the same run, all roles', () => { for (const role of DEPTS) { const c = { role, seed: 'x1', days: 20 }; assert.equal(strip(play(c, 'random')), strip(play(c, 'random'))) } })
ok('replaying the log rebuilds the run exactly, with levers and CapEx', () => { for (const role of DEPTS) { const c = { role, seed: 'x2', days: 18 }; const g = play(c, 'random', { levers: true, capex: true }); assert.equal(strip(replay(c, g.log)), strip(g)) } })
ok('different seeds differ', () => assert.notEqual(strip(play({ role: 'etp', seed: 'a', days: 15 }, 'middle')), strip(play({ role: 'etp', seed: 'b', days: 15 }, 'middle'))))
ok('cash waterfall reconciles every day', () => { for (const role of DEPTS) { const g = play({ role, seed: 'x3', days: 30 }, 'random', { capex: true }); for (const r of g.s.history) { const sum = r.opening + r.flow.reduce((a, f) => a + f.amt, 0); assert.ok(Math.abs(sum - r.closing) < 0.01, `${role} day ${r.day}: ${sum} vs ${r.closing}`) } } })
ok('no negative stock, no NaN', () => { for (const role of DEPTS) for (const p of ['worst', 'random']) { const g = play({ role, seed: 'x4', days: 30 }, p); for (const r of g.s.history) for (const [k, v] of Object.entries(r)) if (typeof v === 'number') { assert.ok(Number.isFinite(v), `${k} ${v}`); if (['rm', 'wip', 'fg', 'hold', 'backlog', 'shipped', 'blended'].includes(k)) assert.ok(v >= -1e-6, `${k} ${v}`) } } })
ok('every run length 15 to 30 deals a full schedule with rising shocks', () => { for (let days = 15; days <= 30; days++) { const p = buildSchedule({ role: 'quality', seed: 's', days }); assert.equal(Object.keys(p).length, days); assert.ok(Object.values(p).filter((d) => d.shock).length >= 4); const own = Object.values(p).map((d) => d.cards[0]); own.forEach((c, i) => assert.ok(!own.slice(Math.max(0, i - 3), i).includes(c), 'repeat')) } })
ok('cards are well formed', () => { for (const [id, c] of Object.entries(CARD)) { assert.equal(c.opts.length, 3, id); for (const o of c.opts) { for (const d in o.fx.t || {}) assert.ok(DEPTS.includes(d), id + d); if (o.asks) assert.ok(DEPTS.includes(o.asks)) } } assert.ok(DEPTS.every((d) => ROLE_CARDS[d].length === 8)); assert.equal(SHOCKS.length, 12) })
ok('causal table links real departments and every edge is read by the engine', () => { const src = readFileSync('src/sim/stages/index.js', 'utf8'); for (const e of EDGES) { assert.ok(DEPTS.includes(e.from) && DEPTS.includes(e.to)); assert.ok(src.includes(`'${e.id}'`), 'unread ' + e.id) } })
ok('score weights sum to 1', () => assert.ok(Math.abs(Object.values(WEIGHTS).reduce((a, b) => a + b) - 1) < 1e-9))
ok('changeover project matches the case: 163.2 h a month, 4.06 month payback', () => { assert.ok(Math.abs(96 * (3.5 - 1.8) - 163.2) < 1e-9); const g = newGame({ role: 'processing', seed: 'q', days: 15 }); assert.ok(Math.abs(appraise(g.s, 'smed').payback - 4.06) < 0.01); assert.ok(Math.abs(PROJECTS.smed.save / 12 - 10.1) < 0.01) })
ok('invalid actions leave the game unchanged', () => { const g = newGame({ role: 'admin', seed: 'q', days: 15 }); assert.equal(gameReducer(g, { type: 'run' }), g); assert.equal(gameReducer(g, { type: 'lever', id: 'lineSpeed', v: 2 }), g) })
ok('butterfly log returns ranked causes', () => { const c = { role: 'packaging', seed: 'x5', days: 20 }; const g = play(c, 'random', { capex: true }); const t0 = Date.now(); const rows = top3(g.log.map((_, i) => analyseOne(c, g.log, g, i))); assert.ok(rows.length > 10); console.log('     ', Date.now() - t0, 'ms for', g.log.length, 'decisions, score', finalScore(g.s).toFixed(1)); for (const r of rows.slice(0, 3)) { const k = chain(r); console.log('     ', 'day', r.day, r.title || r.key, '>', r.label, r.impact.toFixed(2), k.facts.join('; '), '|', k.depts.map((d) => d.name + (d.v > 0 ? '+' : '') + d.v.toFixed(1)).join(' ')) } })
ok('UI copy has no em or en dashes', () => { const walk = (d) => readdirSync(d).flatMap((f) => (statSync(d + '/' + f).isDirectory() ? walk(d + '/' + f) : [d + '/' + f])); for (const f of walk('src')) if (/\.(jsx?|css)$/.test(f)) assert.ok(!/[\u2013\u2014]/.test(readFileSync(f, 'utf8')), f) })
console.log(`\n${n} checks passed`)
