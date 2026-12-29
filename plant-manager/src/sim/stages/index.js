// One pure function per plant stage. Each takes the day context `c` and mutates only `c`,
// which is a private draft cloned by advance(). Order matters: material flows down the list.
import { P, PRICE, SRC } from '../config.js'
import { W } from '../causal.js'
import { rand, normal } from '../rng.js'

export const clamp = (v, a = 0, b = 100) => Math.min(b, Math.max(a, v))
const lerp01 = (v, a, b) => clamp((v - a) / (b - a), 0, 1)

export function receiving(c) {
  const { s, p, r } = c
  const due = s.pipeline.filter((o) => o.eta <= s.day)
  s.pipeline = s.pipeline.filter((o) => o.eta > s.day)
  let arrived = 0
  for (const o of due) {
    const mix = s.dock + o.qty
    s.dockDefect = mix > 0 ? (s.dockDefect * s.dock + o.defect * o.qty) / mix : o.defect
    s.dock = mix
    arrived += o.qty
    const amt = o.qty * P.materialValue * (1 + o.ppv / 100)
    if (s.frozen) c.pay('Advance payments', amt)
    else { // two part-payments a day apart keep the cash curve readable
      s.ap.push({ due: s.day + P.payTerms, amt: amt / 2 }, { due: s.day + P.payTerms + 1, amt: amt / 2 })
    }
    r.ppvValue = (r.ppvValue || 0) + (o.qty * P.materialValue * o.ppv) / 100
  }
  const put = Math.min(s.dock, p.putaway)
  const incoming = s.dockDefect * (1 - p.rmScreen)
  const total = s.rm + put
  s.rmDefect = total > 0 ? (s.rmDefect * s.rm + incoming * put) / total : s.rmDefect
  s.dock -= put
  s.rm = total
  s.accuracy = clamp(s.accuracy + p.countRate - 0.05, 80, 99.6)
  r.arrived = arrived
  r.dock = s.dock
  c.act('bulk_dock', lerp01(s.dock, 5, 120))
}

const breakdownRisk = (health, extra) => clamp(0.015 + (74 - health) * 0.006, 0.008, 0.4) * (1 + extra)

export function processing(c) {
  const { s, p, r } = c
  const H = P.blenders * P.hoursPerBlender
  const powerLost = p.power * (1 - p.dgCover)
  const risk = breakdownRisk(s.health.proc, p.breakdown)
  const down = c.calm ? risk : rand(s.seed, s.day, 'bdProc') < risk ? 1 : 0
  if (!c.calm && down) c.alarm('processing', 'crit', `Blender ${1 + Math.floor(rand(s.seed, s.day, 'bl') * 6)} down, 26 h lost`, 'machine')
  const coH = p.co * p.coHours
  const hours = H * (1 + p.crew - (0.02 + 0.0015 * (100 - s.health.proc))) + p.overtime * 10 - p.pmHoursProc - coH - powerLost * P.blenders * W.power_proc - down * 26
  const avail = clamp(hours / H, 0.05, 1.05)
  const fat = Math.max(0, s.fatigue - 30)
  const perf = P.basePerfProc * p.blendSpeed * (1 - fat * W.fatigue_perf)
  const possible = H * P.blendRate * avail * perf * Math.max(0, 1 + p.procAvail)
  const usable = s.rm * clamp(1 - (96 - s.accuracy) * 0.006, 0.85, 1)
  const wipRoom = Math.max(0, P.wipCap - s.wip) + r.packPlan
  const etpHead = (c.etpCapacity + Math.max(0, P.tankCap - s.tank) - p.co * W.changeover_effluent) / P.effluentPerTonne
  const throttled = s.tank > P.tankCap * 0.85 ? Math.min(etpHead, possible * (1 - 0.9 * lerp01(s.tank, P.tankCap * 0.85, P.tankCap * 1.05))) : etpHead
  const want = Math.min(possible, r.plan)
  const out = Math.max(0, Math.min(want, usable, wipRoom, throttled))
  const lost = Math.max(0, want - out)
  const why = lost < 1 ? null : out >= throttled - 0.01 ? 'etp' : out >= usable - 0.01 ? 'rm' : 'wip'
  r.starveRM = why === 'rm' ? lost : 0
  r.throttle = why === 'etp' ? lost : 0
  r.blocked = why === 'wip' ? lost : 0
  const waste = p.co * p.coLoss
  s.rm = Math.max(0, s.rm - out)
  s.wip += Math.max(0, out - waste)
  r.waste = waste
  r.procDefect = clamp(1.7 + (p.blendSpeed - 1) * 100 * W.blendSpeed_defects + s.rmDefect * W.rm_defects + fat * W.fatigue_defects * 0.5 + Math.max(0, 78 - s.health.proc) * 0.03 + p.procDefect, 0.4, 30)
  const perfAct = possible > 0 ? perf * (1 - lost / possible) : 0
  r.aProc = avail
  r.pProc = clamp(perfAct, 0, 1.05)
  r.qProc = 1 - r.procDefect / 100
  r.oeeProc = clamp(100 * Math.min(1, avail) * r.pProc * r.qProc)
  r.blended = out
  r.blendCap = possible
  r.coHours = coH
  r.powerLost = powerLost
  s.health.proc = clamp(s.health.proc + p.healProc - Math.max(0, p.blendSpeed - 1) * 12 - down * 1.5)
  c.cost('Changeover cleaning', p.co * p.coClean)
  c.act('blendSpeed_defects', (p.blendSpeed - 1) * 11)
  c.act('rm_starve', lerp01(r.starveRM, 0, 30))
  c.act('tank_throttle', lerp01(r.throttle, 0, 30))
  c.act('wip_block', lerp01(r.blocked, 0, 30))
  c.act('power_proc', lerp01(powerLost, 0, 5))
  c.act('changeover_effluent', (p.co - P.changeoversPerDay) / 2)
  c.act('rm_defects', (s.rmDefect - 0.8) / 1.6)
}

export function packaging(c) {
  const { s, p, r } = c
  const risk = breakdownRisk(s.health.pack, p.breakdown)
  const down = c.calm ? risk : rand(s.seed, s.day, 'bdPack') < risk ? 1 : 0
  if (!c.calm && down) c.alarm('packaging', 'crit', `Line ${1 + Math.floor(rand(s.seed, s.day, 'ln') * 2)} down, 9 h lost`, 'machine')
  const H = p.packLines * P.hoursPerBlender
  const block = Math.max(0, s.hold - 30) * W.hold_blocks
  const powerLost = p.power * (1 - p.dgCover)
  const fat = Math.max(0, s.fatigue - 30)
  const avail = clamp(1 + p.crew - 0.085 - 0.0016 * (100 - s.health.pack) - block - powerLost / 22 - (down * 9) / H + p.overtime * 0.09 - p.pmHoursPack / 44 + p.packAvail, 0.05, 1.05)
  const perf = P.basePerfPack * p.packSpeed * (1 - fat * W.fatigue_perf)
  const possible = H * P.packRate * avail * perf
  const want = Math.min(possible, r.packPlan)
  const out = Math.max(0, Math.min(want, s.wip))
  const lost = Math.max(0, want - out)
  s.wip -= out
  r.starveWIP = lost
  r.packDefect = clamp(1 + (p.packSpeed - 1) * 100 * W.packSpeed_defects + fat * W.fatigue_defects * 0.5 + Math.max(0, 78 - s.health.pack) * 0.035 + p.packDefect, 0.2, 30)
  r.aPack = avail
  r.pPack = clamp(perf * (1 - (possible > 0 ? lost / possible : 0)), 0, 1.05)
  r.qPack = 1 - r.packDefect / 100
  r.oeePack = clamp(100 * Math.min(1, avail) * r.pPack * r.qPack)
  r.packed = out
  r.packCap = possible
  s.health.pack = clamp(s.health.pack + p.healPack - Math.max(0, p.packSpeed - 1) * 14 - down * 1.5)
  c.act('packSpeed_defects', (p.packSpeed - 1) * 8)
  c.act('wip_starve', lerp01(lost, 0, 30))
  c.act('hold_blocks', lerp01(block, 0, 0.18))
  c.act('fatigue_perf', lerp01(fat, 0, 40))
}

export function quality(c) {
  const { s, p, r } = c
  const d = (r.procDefect + r.packDefect) / 100
  const det = clamp(0.78 + 0.5 * (p.rigor - 1), 0.3, 0.97)
  const queue = s.labq + r.packed
  const tested = Math.min(queue, p.labCap)
  s.labq = queue - tested
  const caught = tested * d * det
  const escaped = tested * d * (1 - det)
  s.hold += caught
  const disposed = s.hold * p.holdRate
  const reworked = disposed * p.rework
  const scrapped = disposed - reworked
  s.hold -= disposed
  s.fg += tested - caught + reworked
  r.fpy = 100 * (1 - d)
  r.scrapT = scrapped
  r.scrapPct = r.packed > 0 ? (100 * (scrapped + r.waste)) / (r.packed + scrapped) : 0
  r.escaped = escaped
  r.hold = s.hold
  r.labq = s.labq
  r.tested = tested
  const creditNote = escaped * PRICE * W.escape_cash * 0.7
  // Total cost of quality = prevention + appraisal + internal failure + external failure
  r.cogq = 0.55 * p.rigor + 0.25
  r.internal = scrapped * P.materialValue * (1 - P.scrapRecovery) + reworked * 0.08
  r.copq = r.internal + creditNote
  r.tcq = r.cogq + r.copq
  c.cost('Credit notes', creditNote)
  c.cost('Rework', reworked * 0.08)
  c.act('escape_cash', (creditNote - 1.3) / 3)
  c.act('fatigue_defects', lerp01(Math.max(0, s.fatigue - 30), 0, 40))
}

export function etp(c) {
  const { s, p, r } = c
  const inflow = r.blended * P.effluentPerTonne + p.co * W.changeover_effluent + r.scrapT * W.scrap_effluent
  const cap = c.etpCapacity
  const treated = Math.min(s.tank + inflow, cap)
  s.tank = s.tank + inflow - treated
  const overflow = Math.max(0, s.tank - P.tankCap)
  s.tank = Math.min(s.tank, P.tankCap)
  const ration = c.cash < 60 ? W.cash_maint * lerp01(60 - c.cash, 0, 60) : 0
  const dosing = Math.max(0.4, p.dosing - ration)
  const load = cap > 0 ? treated / cap : 1
  const noise = c.calm ? 0 : normal(s.seed, s.day, 'cod') * 7
  r.cod = (P.codBase * Math.sqrt(clamp(load, 0.3, 1)) * (1 + 0.22 * (s.tank / P.tankCap))) / dosing / (0.62 + 0.38 * clamp(s.health.etp / 78, 0, 1.15)) * 1.06 + noise + overflow * 1.5
  r.breach = r.cod > P.codLimit ? 1 : 0
  r.inflow = inflow
  r.treated = treated
  r.etpCap = cap
  r.tankPct = (100 * s.tank) / P.tankCap
  const hit = r.breach ? W.breach_admin * clamp((r.cod - P.codLimit) / 30, 0.4, 2) : 0
  s.compliance = clamp(s.compliance + (r.breach ? -hit : r.cod < 215 ? 0.7 : 0.25))
  if (r.breach) c.alarm('etp', 'crit', `COD ${Math.round(r.cod)} mg/L against a 250 limit`, 'compliance')
  else if (r.cod > 235) c.alarm('etp', 'warn', `COD ${Math.round(r.cod)} mg/L, close to the limit`, 'compliance')
  const cost = Math.max(0.05, P.etpCostPerDay + p.etpCost)
  r.etpCost = cost
  r.etpPerKL = treated > 0 ? (cost * 1e5) / (treated * 1000) * 1000 : 0
  s.health.etp = clamp(s.health.etp + p.healEtp - Math.max(0, load - 0.92) * 8)
  c.cost('Effluent treatment', cost)
  if (p.inspect > 0) {
    const fail = r.breach || s.compliance < 45
    r.inspection = fail ? 'failed' : 'cleared'
    if (fail) {
      c.pay('Pollution board fine', 14 * p.inspect)
      s.compliance = clamp(s.compliance - 12)
      s.mods.push({ k: 'procAvail', v: -0.45, from: s.day + 1, until: s.day + 1, tag: 'Part closure order' })
    } else s.compliance = clamp(s.compliance + 7)
  }
  c.act('scrap_effluent', (r.scrapT - 1) / 6)
  c.act('breach_admin', lerp01(hit, 0, 12))
  c.act('power_etp', lerp01(r.powerLost, 0, 5))
  c.act('cash_maint', lerp01(ration, 0, W.cash_maint))
}

export function dispatch(c) {
  const { s, p, r } = c
  const noise = c.calm ? 0 : normal(s.seed, s.day, 'demand') * P.demandSd
  const demand = P.demand * (1 + (P.demandGrowth * s.day) / s.days) * (1 + noise) * p.demand
  const orders = demand + s.backlog
  const shipped = Math.max(0, Math.min(s.fg, orders, 86 * p.truck))
  const onTime = Math.max(0, shipped - s.backlog * 0.6)
  r.fill = 100 * Math.min(1, shipped / orders)
  r.otif = 100 * clamp((onTime / demand) * (0.965 + p.mixFill) * (1 - (r.escaped / Math.max(1, r.tested)) * 1.5), 0, 0.995)
  s.fg -= shipped
  const open = orders - shipped
  const lostSales = open * P.lossOfBacklog
  s.backlog = open - lostSales
  s.ema = s.ema * 0.75 + demand * 0.25
  r.demand = demand
  r.shipped = shipped
  r.backlog = s.backlog
  r.lostSales = lostSales
  r.revenue = shipped * (PRICE + p.price * 0.01)
  s.ar.push({ due: s.day + P.dso, amt: r.revenue })
  c.cost('Late penalties', s.backlog * P.latePenalty)
  c.act('ship_cash', lerp01(demand - shipped, 0, 35))
}

export function finance(c) {
  const { s, p, r } = c
  const FLEX = 0.35 // share of supplier spend whose payment date Accounts can move
  let receipts = 0
  s.ar = s.ar.filter((x) => (x.due <= s.day ? ((receipts += x.amt), false) : true))
  let paid = 0
  const keep = []
  for (const x of s.ap) {
    if (x.due === undefined) continue
    const flex = x.flex ?? x.amt * FLEX
    const fixed = x.fixedPaid ? 0 : x.amt * (1 - FLEX)
    const n = { ...x, flex }
    if (!n.fixedPaid && x.due <= s.day) { paid += fixed; n.fixedPaid = true }
    if (n.flex > 0 && x.due + p.payLag <= s.day) { paid += flex; n.flex = 0 }
    if (!n.fixedPaid || n.flex > 0) keep.push(n)
  }
  s.ap = keep
  r.overdue = s.ap.reduce((a, x) => a + (x.due < s.day ? x.flex : 0), 0)
  c.receive('Customer receipts', receipts)
  c.pay('Supplier payments', paid)
  c.cost('Conversion', r.blended * P.conversion)
  c.cost('Payroll and overhead', P.fixedPerDay + p.dayCost)
  c.cost('Overtime', p.overtime * 4)
  if (p.payLag > 0) s.goodwill = clamp(s.goodwill - p.payLag * W.late_pay_goodwill)
  else s.goodwill = clamp(s.goodwill + (p.payLag < 0 ? 0.9 : (74 - s.goodwill) * 0.05))
  const was = s.frozen
  s.frozen = s.frozen ? s.goodwill < 45 : s.goodwill < 35
  if (s.frozen && !was) c.alarm('procurement', 'crit', 'Suppliers have frozen credit', 'credit')
  c.act('late_pay_goodwill', lerp01(Math.max(0, p.payLag), 0, 6))
  c.act('credit_freeze', s.frozen ? 1 : lerp01(55 - s.goodwill, 0, 20) * 0.5)
}

export function people(c) {
  const { s, p, r } = c
  const strain = p.overtime * W.ot_fatigue + Math.max(0, p.packSpeed - 1) * 8 + Math.max(0, p.blendSpeed - 1) * 8
  s.fatigue = clamp(s.fatigue + strain - p.relief - s.fatigue * 0.06 - Math.max(0, p.crew) * 12)
  r.overtime = p.overtime
  c.act('ot_fatigue', (p.overtime - 0.15) * 1.6)
}

export function replenish(c) {
  const { s, p, r } = c
  const interval = p.bulk > 0.5 ? 4 : p.bulk < -0.5 ? 1 : 2
  const lead = p.leadTime + (s.frozen ? W.credit_freeze : 0)
  const forecast = s.ema * 1.03 + s.backlog / 8
  if (s.day % interval === 0) {
    const seen = s.rm * (1 + Math.max(0, 97 - s.accuracy) * 0.01)
    const position = seen + s.dock + s.pipeline.reduce((a, o) => a + o.qty, 0)
    const target = forecast * (lead + p.cover + interval / 2)
    const qty = Math.max(0, target - position)
    if (qty > 3) {
      const id = `${s.day}`
      const late = !c.calm && rand(s.seed, s.day, 'late') < p.leadRisk ? 2 : 0
      s.pipeline.push({ id, qty, eta: s.day + Math.round(lead) + late, defect: p.rmDefect, ppv: p.ppv })
      r.ordered = qty
    }
  }
  r.lead = lead
  // Time to survive against time to the next confirmed receipt
  const use = Math.max(20, s.ema)
  r.tts = (s.rm + s.dock) / use
  const next = s.pipeline.length ? Math.min(...s.pipeline.map((o) => o.eta)) - s.day : lead
  r.ttr = Math.max(0, next)
  r.exposure = Math.max(0, r.ttr - r.tts)
}
export { SRC }
