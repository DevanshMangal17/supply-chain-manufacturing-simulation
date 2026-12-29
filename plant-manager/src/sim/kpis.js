// KPI definitions. bad and good set the 0 to 100 scale; warn sits between them.
import { P } from './config.js'
import { avgTrust } from './scoring.js'
const K = (label, unit, get, bad, good, target, concept, digits = 0, pre = '') => ({ label, unit, get, bad, good, target, concept, digits, pre })
export const KPI = {
  otif: K('OTIF', '%', (r) => r.otif, 60, 97, 95, 'otif'),
  oeePack: K('Packaging OEE', '%', (r) => r.oeePack, 50, 85, 80, 'oee'),
  oeeProc: K('Blending OEE', '%', (r) => r.oeeProc, 50, 82, 77, 'oee'),
  fpy: K('First pass yield', '%', (r) => r.fpy, 90, 97, 96, 'coq', 1),
  scrap: K('Scrap rate', '%', (r) => r.scrapPct, 5, 1.2, 2, 'coq', 1),
  hold: K('Stock on hold', ' t', (r) => r.hold, 30, 3, 8, 'coq'),
  tcq: K('Cost of quality', ' L/d', (r) => r.tcq, 8, 2, 3, 'coq', 1, '₹'),
  escapes: K('Defects escaped', ' t', (r) => r.escaped, 2, 0.3, 0.6, 'escape', 2),
  tts: K('Stock cover', ' d', (r) => r.tts, 0.8, 3.2, 2.5, 'ttsttr', 1),
  exposure: K('Supply exposure', ' d', (r) => r.exposure, 3, 0, 0, 'ttsttr', 1),
  ppv: K('Purchase price variance', '%', (r) => r.ppvPct, 5, -2.5, 0, 'ppv', 1),
  goodwill: K('Supplier goodwill', '', (r) => r.goodwill, 35, 80, 65, 'scorecard'),
  c2c: K('Cash-to-cash', ' d', (r) => r.c2c, 14, 5, 7, 'c2c', 1),
  cash: K('Cash', ' L', (r) => r.cash, 40, 260, 150, 'c2c', 0, '₹'),
  wc: K('Working capital', ' L', (r) => r.wc, 900, 520, 660, 'c2c', 0, '₹'),
  accuracy: K('Inventory accuracy', '%', (r) => r.accuracy, 88, 99, 97, 'accuracy', 1),
  dock: K('Dock queue', ' t', (r) => r.dock, 80, 0, 15, 'dockstock'),
  overdue: K('Overdue payables', ' L', (r) => r.overdue, 150, 0, 25, 'c2c', 0, '₹'),
  coHours: K('Changeover hours', ' h', (r) => r.coHours, 18, 6, 10, 'smed', 1),
  costKg: K('Cost per kg', '', (r) => r.costKg, 150, 130, 138, 'cost', 1, '₹'),
  cod: K('Outlet COD', ' mg/L', (r) => r.cod, 280, 185, 225, 'cod'),
  etpKL: K('Treatment cost', '/KL', (r) => r.etpPerKL, 900, 250, 400, 'cod', 0, '₹'),
  tank: K('Holding tank', '%', (r) => r.tankPct, 95, 10, 50, 'cod'),
  compliance: K('Compliance index', '', (r) => r.compliance, 25, 95, 75, 'compliance'),
  fatigue: K('Crew fatigue', '', (r) => r.fatigue, 70, 15, 38, 'peopleburden'),
  power: K('Power hours lost', ' h', (r) => r.powerLost, 6, 0, 1, 'resilience', 1),
  wip: K('WIP ahead of lines', ' t', (r) => r.wip, 120, 45, 70, 'toc'),
  labq: K('Lab queue', ' t', (r) => r.labq, 30, 0, 6, 'toc'),
  hPack: K('Line health', '', (r) => r.hPack, 45, 88, 74, 'tpm'),
  hProc: K('Blender health', '', (r) => r.hProc, 45, 88, 74, 'tpm'),
  hEtp: K('Aerator health', '', (r) => r.hEtp, 45, 88, 74, 'tpm'),
  trust: K('Average peer trust', '', (r, s) => avgTrust(s), 30, 80, 58, 'trust'),
}
export const kpiScore = (id, r, s) => { const k = KPI[id]; const v = k.get(r, s); return Math.min(100, Math.max(0, ((v - k.bad) / (k.good - k.bad)) * 100)) }
export const kpiStatus = (id, r, s) => {
  const k = KPI[id], v = k.get(r, s), up = k.good > k.bad
  if (up ? v >= k.target : v <= k.target) return 'ok'
  const mid = k.bad + (k.target - k.bad) * 0.45
  return (up ? v >= mid : v <= mid) ? 'warn' : 'crit'
}
export const fmtKpi = (id, v) => { const k = KPI[id]; const n = Math.abs(v).toFixed(k.digits); return `${v < 0 && +n !== 0 ? '-' : ''}${k.pre}${n}${k.unit}` }

export const ROLES = {
  packaging: { name: 'Production: Packaging', tag: 'Production', brief: 'You run two bagging lines at the end of the chain. You are usually the constraint, and everyone upstream hides behind you.', primary: ['oeePack', 'otif'], secondary: ['fpy', 'wip', 'hold', 'hPack'], hard: 'Speed gives you tonnes and takes back seals.', owns: 'Line speed, line allocation, maintenance windows' },
  processing: { name: 'Production: Processing', tag: 'Production', brief: 'You run six blenders. Two carry GLX volume and four carry 30 variants with 96 changeovers a month.', primary: ['oeeProc', 'fpy'], secondary: ['coHours', 'costKg', 'wip', 'hProc'], hard: 'Every changeover costs blender hours and sends washdown to the ETP.', owns: 'Blend rate, campaign length, maintenance windows' },
  quality: { name: 'Quality Assurance', tag: 'Quality', brief: 'You decide what ships. The lab tests about 80 t a day and the floor makes nearly that much.', primary: ['fpy', 'escapes'], secondary: ['hold', 'labq', 'tcq', 'scrap'], hard: 'A strict lab becomes the constraint. A loose one ships the problem.', owns: 'Inspection plan, incoming checks, hold disposition' },
  stores: { name: 'Stores & Accounts', tag: 'Stores', brief: 'You hold the resin and the cheque book. Late payments look free for about a week.', primary: ['tts', 'cash'], secondary: ['c2c', 'accuracy', 'dock', 'overdue'], hard: 'Stretching suppliers funds today and starves next week.', owns: 'Payment timing, dock crew, cycle counts' },
  procurement: { name: 'Procurement', tag: 'Procurement', brief: 'You buy ₹70 L of material a day. Your scorecard loves price. The plant needs reliability.', primary: ['ppv', 'tts'], secondary: ['goodwill', 'exposure', 'fpy', 'wc'], hard: 'The cheapest lot brings defects, dock queues or a cash hole.', owns: 'Safety cover, sourcing mix, order pattern' },
  etp: { name: 'Effluent Treatment (ETP)', tag: 'ETP', brief: 'You treat about 95 KL a day. Nobody calls until the outlet crosses 250 mg/L.', primary: ['cod', 'compliance'], secondary: ['tank', 'etpKL', 'hEtp', 'cash'], hard: 'You cannot stop the washdown. You can only be ready for it.', owns: 'Dosing, treatment shifts, aerator maintenance' },
  admin: { name: 'Admin', tag: 'Admin', brief: 'You run rosters, power, permits and the space between departments.', primary: ['fatigue', 'costKg'], secondary: ['compliance', 'power', 'trust', 'otif'], hard: 'Overtime fixes tonight and breaks Thursday.', owns: 'Overtime policy, contract labour, power cover' },
}
export const PILLAR = {
  service: ['Service', 'OTIF'], process: ['Process quality', 'Yield and lowest-stage OEE'], cost: ['Cost', 'Cost per kg'],
  capital: ['Capital', 'Cash, cash-to-cash, overdue'], sustain: ['Sustainability', 'Compliance and outlet COD'], risk: ['Risk and resilience', 'Exposure, asset health, goodwill'],
}
export function roleScore(role, s) {
  const h = s.history
  const avg = (id) => h.reduce((a, r) => a + kpiScore(id, r, s), 0) / Math.max(1, h.length)
  const { primary, secondary } = ROLES[role]
  return primary.reduce((a, k) => a + avg(k), 0) / primary.length * 0.65 + secondary.reduce((a, k) => a + avg(k), 0) / secondary.length * 0.35
}
export { P }
