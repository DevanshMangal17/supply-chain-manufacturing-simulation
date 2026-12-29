import { O } from './dsl.js'
// Stances offered in the morning huddle, chosen by the active constraint.
export const STANCES = {
  packaging: [
    O('Push overtime', 'Lines run longer today. Crews tire.', { m: [['overtime', 0.4, 1]], t: { admin: -3, packaging: 2 } }),
    O('Subordinate to the lines', 'Blending and Quality serve the constraint.', { m: [['packAvail', 0.03, 1], ['blendSpeed', -0.02, 1], ['labCap', 6, 1]], t: { packaging: 3, processing: -1 } }),
    O('Request CapEx fast-track', 'Build the case. Board support rises.', { boardBoost: 6, t: { stores: -1 } })],
  processing: [
    O('Push overtime', 'More blender hours today.', { m: [['overtime', 0.4, 1]], t: { admin: -3, processing: 2 } }),
    O('Cut changeovers for a day', 'Hours back. One variant order slips.', { m: [['co', -1.2, 1], ['mixFill', -0.015, 1]], t: { etp: 2, packaging: -1 } }),
    O('Protect planned maintenance', 'Accept today\'s gap. Health improves.', { proc: 3, m: [['procAvail', -0.025, 1]], t: { processing: 3 } })],
  stores: [
    O('Escalate to Procurement', 'Works in proportion to trust.', { rm: 16, cash: -1.8, t: { procurement: -2 } }, { asks: 'procurement' }),
    O('Clear the dock first', 'All hands on put-away.', { m: [['putaway', 26, 1], ['packAvail', -0.015, 1]], t: { stores: 3 } }),
    O('Blend what is in stock', 'Resequence around the gap.', { m: [['co', 0.6, 1]], t: { processing: -2 } })],
  quality: [
    O('Absorb scrap', 'Clear the floor. Write off the loss.', { hold: -7, cash: -1.6, t: { packaging: 3, stores: -2 } }),
    O('Swarm the cause', 'An hour at the line with Quality.', { m: [['packAvail', -0.02, 1], ['packDefect', -0.35, 4], ['procDefect', -0.25, 4]], t: { quality: 4 } }),
    O('Fast-track retests', 'Lab reprioritises for the day.', { hold: -5, fg: 4.5, m: [['labCap', -7, 1]], t: { quality: -2, packaging: 3 } }, { asks: 'quality' })],
  etp: [
    O('Cut washdown today', 'Fewer changeovers. Tank recovers.', { m: [['co', -1.3, 1], ['mixFill', -0.012, 1]], tank: -6, t: { etp: 4, processing: -2 } }),
    O('Buy margin with chemicals', '₹1.2 L of extra dosing.', { cash: -1.2, m: [['dosing', 0.12, 1]], t: { etp: 2, stores: -1 } }),
    O('Hold the plan', 'Trust the average.', { t: { etp: -3 } })],
  cash: [
    O('Chase receivables', 'Pull ₹12 L forward. Dealers grumble.', { cash: 12, m: [['demand', -0.02, 3]], t: { stores: 3 }, later: { in: 5, fx: { cash: -11 }, dept: 'stores' } }),
    O('Freeze discretionary spend', 'Saves ₹0.8 L a day. Maintenance feels it.', { m: [['dayCost', -0.8, 3]], proc: -1.5, pack: -1.5, etp: -1.5, t: { stores: 3, processing: -2, etp: -2 } }),
    O('Protect operations', 'No cuts on the floor.', { t: { stores: -3, processing: 2, packaging: 2 } })],
  people: [
    O('Give crews a lighter day', 'Output dips. Fatigue falls.', { fatigue: -9, m: [['overtime', -0.15, 1], ['packAvail', -0.025, 1]], t: { admin: 4 } }),
    O('Rotate stations', 'Small recovery at no cost.', { fatigue: -4, m: [['packDefect', 0.15, 1]], t: { admin: 1 } }),
    O('Push through', 'Orders first.', { m: [['overtime', 0.25, 1]], t: { admin: -5, packaging: 1 } })],
  steady: [
    O('Bank improvement time', 'An hour for small fixes on every line.', { m: [['packAvail', -0.015, 1]], pack: 1.8, proc: 1.5, etp: 1, t: { packaging: 1, processing: 1 } }),
    O('Build finished stock', 'A little overtime for tomorrow.', { m: [['overtime', 0.2, 1]], t: { admin: -2 } }),
    O('Walk the interfaces', 'Spend the hour with neighbours.', { t: { stores: 2, procurement: 2, processing: 2, packaging: 2, quality: 2, etp: 2, admin: 2 } })],
}
export const CONSTRAINT_LABEL = {
  packaging: 'Packaging is the constraint', processing: 'Blending is the constraint', stores: 'Material supply is the constraint',
  quality: 'Quality release is the constraint', etp: 'Effluent headroom is the constraint', cash: 'Cash is the constraint',
  people: 'Crew fatigue is the constraint', steady: 'No active constraint',
}
