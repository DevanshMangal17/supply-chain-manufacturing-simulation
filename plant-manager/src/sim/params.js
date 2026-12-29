import { P } from './config.js'
import { leverIndex } from './levers.js'
import { PROJECTS } from './content/capex.js'

const BASE = {
  blendSpeed: 1, packSpeed: 1, pmHoursProc: 0, pmHoursPack: 0, healProc: -0.35, healPack: -0.45, healEtp: -0.2,
  co: P.changeoversPerDay, coHours: P.changeoverHours, coLoss: P.lossPerChangeover, coClean: P.cleanCostPerChangeover,
  mixFill: 0, rigor: 1, labCap: P.labCap, rmScreen: 0.5, holdRate: 0.45, rework: 0.6,
  dosing: 1, etpCap: P.etpCap, etpCost: 0, overtime: 0.15, crew: 0, relief: 0, dgCover: 0.5, power: 0,
  payLag: 0, ppv: 0, dayCost: 0, putaway: P.putaway, countRate: 0, cover: P.cover, rmDefect: 1.6, leadRisk: 0.1,
  leadTime: P.leadTime, bulk: 0, demand: 1, price: 0, truck: 1, procAvail: 0, packAvail: 0, packLines: P.packLines,
  procDefect: 0, packDefect: 0, breakdown: 0, inspect: 0, boardBoost: 0,
}
const LIMITS = {
  truck: [0.2, 1.4], power: [0, 14], dgCover: [0, 0.95], overtime: [0, 1], rmScreen: [0.05, 0.95],
  holdRate: [0.1, 0.9], rework: [0.1, 0.95], rigor: [0.4, 1.5], cover: [0.5, 8], putaway: [30, 170],
  dosing: [0.5, 1.5], leadRisk: [0, 0.6], co: [1.5, 7], rmDefect: [0.2, 6], breakdown: [-0.9, 3],
}

// Effective parameters for today = base + levers + active timed modifiers + commissioned projects.
export function effective(s) {
  const p = { ...BASE }
  const add = (o) => { for (const k in o) p[k] = (p[k] ?? 0) + o[k] }
  for (const id in s.levers) {
    const opt = leverIndex[id].opts[s.levers[id]]
    if (opt) add(opt.p)
  }
  for (const m of s.mods) if (m.from <= s.day && s.day <= m.until) add({ [m.k]: m.v })
  for (const c of s.projects) if (c.live <= s.day) add(PROJECTS[c.id].p)
  for (const k in LIMITS) p[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], p[k]))
  return p
}
