import { P } from '../config.js'
// p: permanent parameter changes once commissioned. save: recurring saving, ₹ L a year. cap: t per day released.
export const PROJECTS = {
  smed: { id: 'smed', name: 'Changeover redesign on 4 variant blenders', cost: 41, save: 121.2, cap: 5.5, stage: 'processing', angles: { savings: 18, capacity: 12, risk: 4 },
    p: { coHours: P.changeoverHoursTarget - P.changeoverHours, coLoss: P.lossPerChangeoverTarget - P.lossPerChangeover, coClean: P.cleanCostPerChangeoverTarget - P.cleanCostPerChangeover, etpCap: 4 },
    note: '3.5 h falls to 1.8 h. Material loss falls from 85 kg to 45 kg. Payback is 4.1 months on savings alone.', src: 'Gharzi Chemicals', dept: 'processing' },
  line3: { id: 'line3', name: 'Third packaging line', cost: 118, save: 0, cap: 24, stage: 'packaging', angles: { savings: 0, capacity: 20, risk: 4 },
    p: { packLines: 0.75, dayCost: 0.5 }, note: 'Adds 24 t a day. Worth nothing unless Blending can feed it and orders exist.', src: '[Assumption]', dept: 'packaging' },
  etpauto: { id: 'etpauto', name: 'Automated ETP dosing and online COD', cost: 46, save: 24, cap: 0, stage: 'etp', angles: { savings: 6, capacity: 2, risk: 22 }, avoid: 'compliance',
    p: { dosing: 0.13, etpCost: -0.06, etpCap: 10, healEtp: 0.4 }, note: 'Steadier COD with less chemical. The value is the fine that never comes.', src: '[Assumption]', dept: 'etp' },
  vision: { id: 'vision', name: 'Inline vision and checkweigher', cost: 38, save: 42, cap: 1.5, stage: 'packaging', angles: { savings: 12, capacity: 4, risk: 14 },
    p: { packDefect: -0.6, rigor: 0.2, labCap: 12 }, note: 'Moves quality spend from failure to prevention. Lab load falls.', src: 'Cost of quality', dept: 'quality' },
  wms: { id: 'wms', name: 'Barcode WMS and dock scheduling', cost: 32, save: 26, cap: 1, stage: 'stores', angles: { savings: 12, capacity: 5, risk: 10 },
    p: { putaway: 26, countRate: 0.6 }, note: 'Dock-to-stock time falls. System stock matches physical stock.', src: 'Inward operations', dept: 'stores' },
  tpm: { id: 'tpm', name: 'Condition monitoring on critical assets', cost: 34, save: 34, cap: 3, stage: 'packaging', angles: { savings: 10, capacity: 9, risk: 12 },
    p: { breakdown: -0.5, healProc: 0.5, healPack: 0.6, healEtp: 0.4 }, note: 'Finds failures while they are still planned work.', src: 'TPM notes', dept: 'processing' },
  power: { id: 'power', name: 'Battery and DG auto-changeover', cost: 30, save: 9, cap: 0.8, stage: 'admin', angles: { savings: 2, capacity: 5, risk: 20 },
    p: { dgCover: 0.42 }, note: 'An option on resilience. Pays only when the grid fails.', src: 'Resilience notes', dept: 'admin' },
  buffer: { id: 'buffer', name: 'Supplier hub beside the plant', cost: 26, save: 20, cap: 0.5, stage: 'stores', angles: { savings: 9, capacity: 3, risk: 15 },
    p: { leadTime: -1.6, leadRisk: -0.05, cover: -0.4 }, note: 'Vendor-managed stock 10 minutes away. Lead time falls to 2 days.', src: 'VMI, bullwhip debrief', dept: 'procurement' },
}
export const ANGLES = { savings: 'Savings case', capacity: 'Capacity case', risk: 'Risk and compliance case' }
