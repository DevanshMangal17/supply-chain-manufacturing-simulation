import { SRC } from './config.js'
// Propagation engine. Every cross-department effect in the daily stages reads its
// weight from this table, so the matrix in the docs, the dependency web and the maths
// cannot drift apart. sign: -1 = the driver hurts the receiver when it rises.
const e = (id, from, to, driver, effect, w, unit, src, why) => ({ id, from, to, driver, effect, w, unit, src, why })
export const EDGES = [
  e('packSpeed_defects', 'packaging', 'quality', 'Line speed above rated', 'More seal and weight defects', 0.22, 'defect pts per 1% speed', SRC.A, 'Quality is one leg of OEE = A × P × Q. Speed gains performance and gives back quality.'),
  e('blendSpeed_defects', 'processing', 'quality', 'Blend rate above rated', 'More off-spec batches', 0.18, 'defect pts per 1% rate', SRC.A, 'Same OEE trade as packaging, applied to the blenders.'),
  e('changeover_effluent', 'processing', 'etp', 'Changeovers', 'Washdown effluent', 6, 'KL per changeover', SRC.GH, 'The case ties changeover cleaning to effluent cost. The KL figure is [Assumption].'),
  e('tank_throttle', 'etp', 'processing', 'Holding tank above 85%', 'Blending is throttled', 1, 'cap on t per day', SRC.A, 'No headroom for washdown means no blending.'),
  e('hold_blocks', 'quality', 'packaging', 'Stock on QA hold above 30 t', 'Staging space blocked', 0.0035, 'availability per t', SRC.WH, 'Quarantine stock occupies staging lanes. The slope is [Assumption].'),
  e('scrap_effluent', 'quality', 'etp', 'Rejected batches', 'Drain and wash load', 4, 'KL per t scrapped', SRC.GH, 'Draining and cleaning feed the ETP. The KL figure is [Assumption].'),
  e('late_pay_goodwill', 'stores', 'procurement', 'Days paid beyond terms', 'Supplier goodwill falls', 0.62, 'points per day late, per day', SRC.SCPC, 'Extending payables improves DPO but may affect supplier relationships.'),
  e('credit_freeze', 'procurement', 'stores', 'Goodwill below 35', 'Advance payment, longer lead time', 2, 'extra lead days', SRC.A, 'Supplier credit freeze.'),
  e('rm_starve', 'stores', 'processing', 'Usable stock below plan', 'Blenders starve', 1, 't per t', SRC.SCPM, 'Drum-Buffer-Rope: protect the constraint from starvation.'),
  e('wip_starve', 'processing', 'packaging', 'WIP below line rate', 'Lines starve', 1, 't per t', SRC.SCPM, 'A stage can only run what the previous stage released.'),
  e('wip_block', 'packaging', 'processing', 'WIP buffer full', 'Blending blocked', 1, 't per t', SRC.SCPM, 'Improving a non-bottleneck creates WIP, not throughput.'),
  e('rm_defects', 'procurement', 'quality', 'Incoming defect rate', 'Off-spec blends', 0.75, 'defect pts per pt', SRC.PSS, 'Lowest price versus incoming ppm and rework in the TCO view.'),
  e('fatigue_defects', 'admin', 'quality', 'Fatigue above 30', 'Operator error', 0.035, 'defect pts per point', SRC.HS, 'Overtime rose while quality fell in the case. The slope is [Assumption].'),
  e('fatigue_perf', 'admin', 'packaging', 'Fatigue above 30', 'Slower lines', 0.0022, 'performance per point', SRC.A, 'Tired crews run slower.'),
  e('power_proc', 'admin', 'processing', 'Power hours lost', 'Blenders down', 1, 'h per h', SRC.A, 'Utilities sit with Admin.'),
  e('power_etp', 'admin', 'etp', 'Power hours lost', 'Aeration stops', 0.03, 'capacity per h', SRC.A, 'Aerators need continuous power.'),
  e('ot_fatigue', 'packaging', 'admin', 'Overtime', 'Fatigue builds', 9, 'points per full OT day', SRC.HS, 'People burden is a hidden cost. The slope is [Assumption].'),
  e('ship_cash', 'packaging', 'stores', 'Shipment shortfall', 'Receipts fall 10 days later', 1, 'x value shipped', SRC.SCPC, 'Cash-to-cash = DIO + DSO - DPO.'),
  e('escape_cash', 'quality', 'stores', 'Defects reaching customers', 'Credit notes', 2.2, 'x batch value', SRC.OS13, 'External failure is part of the cost of poor quality. The multiple is [Assumption].'),
  e('bulk_dock', 'procurement', 'stores', 'Bulk ordering', 'Dock queue and cash tied up', 1, 't over put-away rate', SRC.BW, 'Order batching is a named bullwhip cause.'),
  e('breach_admin', 'etp', 'admin', 'Discharge above limit', 'Regulator exposure', 5.5, 'compliance pts per breach day', SRC.A, 'Regulatory compliance is in the KPI library. The points are [Assumption].'),
  e('cash_maint', 'stores', 'etp', 'Cash below ₹60 L', 'Chemicals and spares rationed', 0.12, 'dosing cut', SRC.A, 'Accounts rations spend when cash is thin.'),
]
export const W = Object.fromEntries(EDGES.map((x) => [x.id, x.w]))
// Two-word tags for the dependency matrix
export const TAGS = {
  packSpeed_defects: 'Seal defects', blendSpeed_defects: 'Off-spec', changeover_effluent: 'Washdown', tank_throttle: 'Throttle', hold_blocks: 'Blocked lanes', scrap_effluent: 'Drained rejects',
  late_pay_goodwill: 'Late pay', credit_freeze: 'Credit freeze', rm_starve: 'Starvation', wip_starve: 'Starvation', wip_block: 'Blocking', rm_defects: 'Bad lots', fatigue_defects: 'Operator error', fatigue_perf: 'Slow crews',
  power_proc: 'Power loss', power_etp: 'No aeration', ot_fatigue: 'Overtime', ship_cash: 'Lost receipts', escape_cash: 'Credit notes', bulk_dock: 'Dock queue', breach_admin: 'Regulator risk', cash_maint: 'Rationing',
}
