import { P, WEIGHTS, DEPTS } from './config.js'
const map = (v, bad, good) => Math.min(100, Math.max(0, ((v - bad) / (good - bad)) * 100))

// Plant health on the six-category framework from the Supply Chain Planning guide.
export function pillars(s, r) {
  const inv = (s.rm + s.dock) * P.materialValue + (s.wip + s.hold + s.labq) * 1.18 + s.fg * 1.22
  const cogs = Math.max(20, r.blended * 1.22 * 0.4 + s.ema * 1.22 * 0.6)
  const ar = s.ar.reduce((a, x) => a + x.amt, 0)
  const ap = s.ap.reduce((a, x) => a + (x.fixedPaid ? 0 : x.amt * 0.65) + (x.flex ?? x.amt * 0.35), 0)
  r.dio = inv / cogs
  r.dso = ar / Math.max(20, s.ema * 1.4)
  r.dpo = ap / cogs
  r.c2c = r.dio + r.dso - r.dpo
  r.wc = inv + ar - ap
  r.inv = inv
  const ope = Math.min(r.oeeProc, r.oeePack)
  r.ope = ope
  return {
    service: map(r.otif, 55, 97),
    process: map(r.fpy, 88, 97) * 0.5 + map(ope, 50, 80) * 0.5,
    cost: map(r.costKg, 150, 129),
    capital: map(s.cash, 0, 260) * 0.6 + map(r.c2c, 18, 5) * 0.25 + map(r.overdue, 160, 0) * 0.15,
    sustain: s.compliance * 0.6 + map(r.cod, 290, 200) * 0.4,
    risk: Math.max(0, map(r.exposure, 4, 0) * 0.4 + map((s.health.proc + s.health.pack + s.health.etp) / 3, 45, 80) * 0.35 + map(s.goodwill, 30, 72) * 0.25),
  }
}
export const composite = (pl) => Object.entries(WEIGHTS).reduce((a, [k, w]) => a + pl[k] * w, 0)

// 0 to 100 index per department. Drives floor colours, the web and option previews.
export function deptIndex(s, r) {
  const c = (v) => Math.min(100, Math.max(0, v))
  return {
    stores: c(100 - r.starveRM * 1.6 - Math.max(0, 2.2 - r.tts) * 16 - Math.max(0, s.dock - 15) * 0.35 - Math.max(0, 97 - s.accuracy) * 3 - Math.max(0, 150 - s.cash) * 0.22 - r.overdue * 0.06),
    procurement: c(100 - Math.max(0, 72 - s.goodwill) * 1.1 - Math.max(0, r.ppvPct) * 5 - r.exposure * 14 - (s.frozen ? 18 : 0) - Math.max(0, s.rmDefect - 0.8) * 9),
    processing: c(map(r.oeeProc, 35, 76) * 0.6 + s.health.proc * 0.4 - r.throttle * 0.8 - r.blocked * 0.5),
    packaging: c(map(r.oeePack, 35, 76) * 0.6 + s.health.pack * 0.4 - r.starveWIP * 0.6),
    quality: c(map(r.fpy, 86, 97) * 0.65 + 35 - Math.max(0, s.hold - 8) * 1.1 - s.labq * 0.8 - Math.max(0, r.escaped - 0.6) * 14),
    etp: c(map(r.cod, 300, 205) * 0.5 + s.health.etp * 0.3 + 22 - Math.max(0, r.tankPct - 35) * 0.45),
    admin: c(100 - Math.max(0, s.fatigue - 24) * 1.1 - Math.max(0, 80 - s.compliance) * 0.55 - r.powerLost * 5),
  }
}
export const status = (v) => (v >= 70 ? 'ok' : v >= 45 ? 'warn' : 'crit')
export const avgTrust = (s) => { const l = DEPTS.filter((d) => d !== s.role); return l.reduce((a, d) => a + s.trust[d], 0) / l.length }
