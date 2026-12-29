import { gameReducer, newGame, finalScore, project, comparePaths, applyFx, landing } from '../src/state/gameReducer.js'
import { CARD } from '../src/sim/content/index.js'
import { STANCES } from '../src/sim/content/huddle.js'
import { LEVERS } from '../src/sim/levers.js'
import { PROJECTS } from '../src/sim/content/capex.js'
import { support } from '../src/sim/finance.js'
import { clone } from '../src/sim/engine.js'
import { rand } from '../src/sim/rng.js'
const score = (g, opt) => {
  const s = clone(g.s); if (opt) applyFx(s, opt.fx, { scale: landing(s, opt) })
  const p = project(s, 5); return p.reduce((a, r) => a + r.score, 0) / 5 + Math.min(0, p.at(-1).cash - 40) * 0.2
}
const best = (g, opts) => opts.map((o, i) => [score(g, o), i]).sort((a, b) => b[0] - a[0])[0][1]
const worst = (g, opts) => opts.map((o, i) => [score(g, o), i]).sort((a, b) => a[0] - b[0])[0][1]
export const POLICY = {
  first: () => 0, middle: () => 1, last: () => 2,
  random: (g, o, k) => Math.floor(rand(g.config.seed, g.s.day, k, 'bot') * 3),
  look: best, worst,
}
export function play(config, policy, { levers = false, capex = false } = {}) {
  let g = newGame(config); const act = POLICY[policy]
  while (g.phase !== 'report') {
    g = gameReducer(g, { type: 'stance', i: act(g, STANCES[g.constraint], 'st') })
    if (levers) for (const l of LEVERS[config.role]) {
      const sc = [0, 1, 2].map((v) => { const s = clone(g.s); s.levers[l.id] = v; return [score({ ...g, s }), v] }).sort((a, b) => b[0] - a[0])[0][1]
      g = gameReducer(g, { type: 'lever', id: l.id, v: policy === 'random' ? Math.floor(rand(config.seed, g.s.day, l.id) * 3) : sc })
    }
    for (const q of g.queue) g = gameReducer(g, { type: 'choose', card: q, i: act(g, CARD[q].opts, q) })
    if (g.board && capex) {
      g = gameReducer(g, { type: 'toBoard' })
      const o = Object.keys(PROJECTS).filter((id) => !g.s.projects.some((p) => p.id === id)).flatMap((id) => ['savings', 'capacity', 'risk'].map((a) => support(g.s, id, a))).map((x, i) => x)
      let pick = null
      for (const id of Object.keys(PROJECTS)) if (!g.s.projects.some((p) => p.id === id)) for (const a of ['savings', 'capacity', 'risk']) { const v = support(g.s, id, a); if (v.ok && (!pick || v.npv / v.cost > pick.n)) pick = { id, a, n: v.npv / v.cost } }
      if (pick) g = gameReducer(g, { type: 'pitch', id: pick.id, angle: pick.a })
    }
    g = gameReducer(g, { type: 'run' }); g = gameReducer(g, { type: 'next' })
  }
  return g
}
export { finalScore }
