// Standing settings. Each role owns three. fx are parameter deltas applied while the setting holds.
const L = (id, label, opts, def = 1) => ({ id, label, def, opts })
const o = (label, note, p) => ({ label, note, p })
export const LEVERS = {
  stores: [
    L('payPolicy', 'Supplier payments', [
      o('Early', '1% discount, cash leaves sooner', { payLag: -4, ppv: -1 }),
      o('On terms', 'Goodwill holds', {}),
      o('Stretch 5 d', 'Cash stays, goodwill falls daily', { payLag: 5 }),
    ]),
    L('dockCrew', 'Dock crew', [
      o('Lean', 'Saves ₹0.4 L a day, slow put-away', { putaway: -26, dayCost: -0.4 }),
      o('Standard', '88 t a day put away', {}),
      o('Extra shift', 'Costs ₹0.7 L a day, clears queues', { putaway: 32, dayCost: 0.7 }),
    ]),
    L('counts', 'Cycle counting', [
      o('Light', 'Accuracy drifts down', { countRate: -0.8, dayCost: -0.15 }),
      o('Standard', 'Accuracy holds', {}),
      o('Strict', 'Accuracy climbs, put-away slows', { countRate: 0.7, putaway: -8, dayCost: 0.2 }),
    ]),
  ],
  procurement: [
    L('coverPolicy', 'Safety cover', [
      o('Lean 1.5 d', 'Frees cash, thin buffer', { cover: -1.5 }),
      o('Standard 3 d', 'Balanced buffer', {}),
      o('Heavy 5 d', 'Survives delays, ties up cash', { cover: 2 }),
    ]),
    L('mix', 'Sourcing mix', [
      o('Lowest price', '4% cheaper, more defects', { ppv: -4, rmDefect: 1.6, leadRisk: 0.12 }),
      o('Dual source', 'Balanced TCO', {}),
      o('Premium', '3% dearer, clean and punctual', { ppv: 3, rmDefect: -0.8, leadRisk: -0.08 }),
    ]),
    L('pattern', 'Order pattern', [
      o('Bulk lots', '1.5% off, arrives in waves', { ppv: -1.5, bulk: 1 }),
      o('Every 2 days', 'Moderate lots', { bulk: 0 }),
      o('Daily call-off', 'Smooth flow, 1% freight premium', { ppv: 1, bulk: -1 }),
    ]),
  ],
  processing: [
    L('blendRate', 'Blend rate', [
      o('95%', 'Gentle on batches and seals', { blendSpeed: -0.05 }),
      o('Rated', 'Design speed', {}),
      o('107%', 'More tonnes, more off-spec', { blendSpeed: 0.07 }),
    ]),
    L('campaign', 'Campaign length', [
      o('Long runs', 'Fewer changeovers, poor variant fill', { co: -1.2, mixFill: -0.04 }),
      o('Mixed', '96 changeovers a month', {}),
      o('Short runs', 'Better variant fill, more washdown', { co: 1.3, mixFill: 0.025 }),
    ]),
    L('pmProc', 'Preventive maintenance', [
      o('Defer', 'Hours back now, health falls', { pmHoursProc: -5, healProc: -2.6 }),
      o('Planned', 'Health holds', {}),
      o('Extra', 'Loses 5 blender hours, health climbs', { pmHoursProc: 5, healProc: 2.4, dayCost: 0.3 }),
    ]),
  ],
  packaging: [
    L('lineSpeed', 'Line speed', [
      o('95%', 'Cleaner seals', { packSpeed: -0.05 }),
      o('Rated', 'Design speed', {}),
      o('110%', 'More tonnes, more defects and wear', { packSpeed: 0.1 }),
    ]),
    L('alloc', 'Line allocation', [
      o('Volume first', 'Both lines on GLX, variants wait', { packAvail: 0.025, mixFill: -0.045 }),
      o('Split', 'Line 1 volume, Line 2 variants', {}),
      o('Variants first', 'Better OTIF mix, more changeovers', { packAvail: -0.03, mixFill: 0.03 }),
    ]),
    L('pmPack', 'Preventive maintenance', [
      o('Defer', 'Hours back now, health falls', { pmHoursPack: -1.4, healPack: -2.8 }),
      o('Planned', 'Health holds', {}),
      o('Extra', 'Loses 1.4 line hours, health climbs', { pmHoursPack: 1.4, healPack: 2.6, dayCost: 0.3 }),
    ]),
  ],
  quality: [
    L('plan', 'Inspection plan', [
      o('Reduced', 'Fast release, more escapes', { rigor: -0.3, labCap: 16, dayCost: -0.3 }),
      o('Standard', 'Catches about 78%', {}),
      o('Tightened', 'Catches more, lab slows', { rigor: 0.25, labCap: -13, dayCost: 0.45 }),
    ]),
    L('incoming', 'Incoming inspection', [
      o('Skip-lot', 'Trust suppliers, faster dock', { rmScreen: -0.35, putaway: 8 }),
      o('Sampling', 'Screens half of defects', {}),
      o('100%', 'Screens most defects, slows dock', { rmScreen: 0.3, putaway: -14, dayCost: 0.3 }),
    ]),
    L('disposition', 'Hold disposition', [
      o('Scrap fast', 'Floor clears, material lost', { holdRate: 0.25, rework: -0.35 }),
      o('Review daily', 'Most holds reworked', {}),
      o('Rework all', 'Saves material, holds linger', { holdRate: -0.15, rework: 0.2 }),
    ]),
  ],
  etp: [
    L('dosing', 'Chemical dosing', [
      o('Lean', 'Saves ₹0.25 L a day, COD climbs', { dosing: -0.16, etpCost: -0.25 }),
      o('Standard', 'COD near 205 mg/L', {}),
      o('High', 'COD margin at ₹0.35 L a day', { dosing: 0.16, etpCost: 0.35 }),
    ]),
    L('shifts', 'Treatment shifts', [
      o('2 shifts', 'Cheaper, tank fills', { etpCap: -24, etpCost: -0.3 }),
      o('Standard', '122 KL a day', {}),
      o('Extended', 'Draws the tank down', { etpCap: 24, etpCost: 0.4 }),
    ]),
    L('pmEtp', 'Aerator maintenance', [
      o('Defer', 'Saves ₹0.2 L a day, health falls', { healEtp: -3, dayCost: -0.2 }),
      o('Planned', 'Health holds', {}),
      o('Extra', 'Capacity dips, health climbs', { healEtp: 2.6, etpCap: -7, dayCost: 0.25 }),
    ]),
  ],
  admin: [
    L('ot', 'Overtime policy', [
      o('None', 'Crews recover', { overtime: -0.15 }),
      o('Limited', 'Light cover for gaps', {}),
      o('Open', 'More hours, fatigue builds', { overtime: 0.45 }),
    ]),
    L('labour', 'Contract labour', [
      o('Lean', 'Saves ₹0.8 L a day', { crew: -0.05, dayCost: -0.8 }),
      o('Standard', 'Rosters filled', {}),
      o('Surge pool', 'Covers absence at ₹1.0 L a day', { crew: 0.035, relief: 1.5, dayCost: 1.0 }),
    ]),
    L('power', 'Power cover', [
      o('Grid only', 'Saves ₹0.3 L a day, exposed', { dgCover: -0.5, dayCost: -0.3 }),
      o('DG standby', 'Half the outage covered', {}),
      o('DG hot', 'Most outages covered', { dgCover: 0.35, dayCost: 0.9 }),
    ]),
  ],
}
export const leverIndex = {}
for (const [dept, ls] of Object.entries(LEVERS)) for (const l of ls) leverIndex[l.id] = { ...l, dept }
export const defaultLevers = () => Object.fromEntries(Object.values(leverIndex).map((l) => [l.id, l.def]))
