import { P } from './config.js'
import { effective } from './params.js'
import { PROJECTS } from './content/capex.js'
import { avgTrust } from './scoring.js'
const cl = (v, a, b) => Math.min(b, Math.max(a, v))
export const npv = (annual, cost, r = P.hurdle, n = P.life) => Array.from({ length: n }, (_, t) => annual / (1 + r) ** (t + 1)).reduce((a, b) => a + b, 0) - cost

// Benefit depends on the live plant: released capacity earns contribution only when
// this stage is the constraint, the other stage can feed or clear it, and demand is waiting.
export function appraise(s, id) {
  const pr = PROJECTS[id]
  const r = s.history.at(-1)
  let saleable = 0
  if (r && pr.cap) {
    const own = pr.stage === 'processing' ? r.blendCap : pr.stage === 'packaging' ? r.packCap : Math.min(r.blendCap, r.packCap)
    const other = pr.stage === 'processing' ? r.packCap : pr.stage === 'packaging' ? r.blendCap : own + 3
    const pull = s.ema * 1.08 + s.backlog / 5 + r.lostSales
    saleable = cl(Math.min(pr.cap, other - own, pull - own), 0, pr.cap)
  }
  const growth = saleable * P.contribution * 312
  const avoided = pr.avoid && r ? cl((r.cod - 190) / 60, 0.1, 1) * 14 * 4 : pr.id === 'power' ? 18 : 0
  const annual = pr.save + growth + avoided
  return { ...pr, saleable, growth, avoided, annual, npv: npv(annual, pr.cost), payback: annual > 0 ? (pr.cost / annual) * 12 : 99, roi: (annual / pr.cost) * 100, down: pr.cost * P.capexDownPayment }
}
export const SUPPORT_NEEDED = 60
export function support(s, id, angle) {
  const a = appraise(s, id)
  const parts = {
    'Base': 34,
    'NPV against cost': cl((a.npv / a.cost) * 9, -18, 22),
    'Payback': cl(((24 - a.payback) / 24) * 14, -12, 14),
    'Pitch angle': a.angles[angle] * (angle === 'risk' ? (s.compliance < 74 || (s.history.at(-1)?.cod ?? 0) > 225 ? 1.1 : 0.7) : angle === 'capacity' ? (a.saleable > 1 ? 1.1 : 0.4) : 0.9),
    'Peer trust': (avgTrust(s) - 56) * 0.5,
    'Groundwork': cl(s.boardBoost, 0, 14),
  }
  const total = cl(Object.values(parts).reduce((x, y) => x + y, 0), 0, 100)
  const block = a.cost > s.capexLeft ? 'Over the remaining quarterly budget' : a.down > s.cash - 25 ? 'Down payment would drain cash' : null
  return { ...a, parts, total, block, ok: total >= SUPPORT_NEEDED && !block }
}
export { effective }
