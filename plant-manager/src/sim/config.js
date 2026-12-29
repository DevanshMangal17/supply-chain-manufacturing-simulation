// All tunable numbers live here. `src` is either a course source or 'A' ([Assumption]).
export const SRC = {
  GH: 'SCPM Assignment 2, Case 5: Gharzi Chemicals',
  SCPM: 'SCPM session notes 1 to 18',
  SCPC: 'Supply Chain Planning slides (PPT MERGED)',
  SCPG: 'Supply Chain Planning Study Guide',
  BW: 'Bullwhip effect debrief',
  OS13: 'Operations Strategy sessions 13 to 15',
  OS10: 'Operations Strategy sessions 10 to 12 and capacity deck',
  OS17: 'Operations Strategy sessions 17 to 18',
  PSS: 'Procurement & Strategic Sourcing Study Guide',
  WH: 'Warehouse KPI library and Inward operations deck',
  HS: 'SCPM Assignment 1, Case 3: HotelServe Linen',
  A: 'A',
}

// Money is in lakh rupees (₹ L), material in tonnes (t), effluent in kilolitres (KL).
export const P = {
  // Taken from the folder
  blenders: 6,
  variantBlenders: 4,
  hoursPerBlender: 22,
  changeoversPerDay: 96 / 26,
  changeoverHours: 3.5,
  changeoverHoursTarget: 1.8,
  lossPerChangeover: 0.085,
  lossPerChangeoverTarget: 0.045,
  cleanCostPerChangeover: 0.14,
  cleanCostPerChangeoverTarget: 0.09,
  materialValue: 1.1, // ₹110/kg = ₹1.10 L per tonne
  contribution: 0.18, // ₹18/kg = ₹0.18 L per tonne
  etpCostPerDay: 9 / 26,
  dso: 10,
  // Game balancing
  conversion: 0.12,
  fixedPerDay: 5.6,
  blendRate: 0.64, // t per blender hour
  packRate: 1.77, // t per line hour
  packLines: 2,
  basePerfProc: 0.92,
  basePerfPack: 0.9,
  demand: 65,
  demandSd: 0.06,
  demandGrowth: 0.08, // over the whole run, so long runs are not steeper
  payTerms: 9,
  leadTime: 4,
  cover: 3,
  putaway: 88,
  labCap: 80,
  wipCap: 130,
  tankCap: 220,
  etpCap: 122,
  effluentPerTonne: 1.05,
  effluentPerChangeover: 6,
  codBase: 192,
  codLimit: 250,
  startCash: 190,
  capexBudget: 160,
  capexDownPayment: 0.3,
  capexLead: 3,
  hurdle: 0.12,
  life: 5,
  lossOfBacklog: 0.12,
  latePenalty: 0.03, // ₹ L per tonne late per day
  scrapRecovery: 0.45,
  escapeMultiple: 2.2,
}
export const PRICE = P.materialValue + P.conversion + P.contribution

export const WEIGHTS = {
  service: 0.25,
  process: 0.2,
  cost: 0.15,
  capital: 0.15,
  sustain: 0.15,
  risk: 0.1,
}
export const FAIL = { cash: 0, compliance: 20, otif5: 0.5 }
export const TARGET_SCORE = 75

export const DEPTS = ['stores', 'procurement', 'processing', 'packaging', 'quality', 'etp', 'admin']
export const DEPT = {
  stores: { name: 'Stores & Accounts', short: 'Stores' },
  procurement: { name: 'Procurement', short: 'Procurement' },
  processing: { name: 'Processing', short: 'Processing' },
  packaging: { name: 'Packaging', short: 'Packaging' },
  quality: { name: 'Quality Assurance', short: 'Quality' },
  etp: { name: 'Effluent Treatment', short: 'ETP' },
  admin: { name: 'Admin', short: 'Admin' },
}
