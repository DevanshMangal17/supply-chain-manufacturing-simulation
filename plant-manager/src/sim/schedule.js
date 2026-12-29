import { ROLE_CARDS, SHARED, SHOCKS } from './content/index.js'
import { rand, shuffle } from './rng.js'

// The full run is dealt from the seed on day 0. It never depends on plant state,
// so replaying with one decision changed meets exactly the same dilemmas and shocks.
export function buildSchedule({ role, seed, days }) {
  const own = [...shuffle(ROLE_CARDS[role], seed, 'own', role), ...shuffle(ROLE_CARDS[role], seed, 'own2', role), ...shuffle(ROLE_CARDS[role], seed, 'own3', role), ...shuffle(ROLE_CARDS[role], seed, 'own4', role)]
  // No dilemma repeats within four days
  for (let i = 1; i < own.length; i++) {
    let j = i
    while (j < own.length - 1 && own.slice(Math.max(0, i - 4), i).some((c) => c.id === own[j].id)) j++
    ;[own[i], own[j]] = [own[j], own[i]]
  }
  const shared = [...shuffle(SHARED, seed, 'shared'), ...shuffle(SHARED, seed, 'shared2')]
  const tier = (t) => shuffle(SHOCKS.filter((k) => k.tier === t), seed, 'tier', t)
  const early = tier(1), late = [...tier(2), ...tier(3)]
  const plan = {}
  const shockDays = []
  let d = 3
  while (d <= days - 1) {
    shockDays.push(d)
    const pace = d / days
    d += (pace < 0.35 ? 4 : pace < 0.7 ? 3 : 2 + Math.round(rand(seed, d, 'gap'))) + (days > 22 && pace < 0.7 ? 1 : 0)
  }
  const seq = []
  shockDays.forEach((day) => {
    const pace = day / days
    const pool = pace < 0.4 ? [early, late] : rand(seed, day, 'pick') < 0.35 ? [early, late] : [late, early]
    const next = pool[0].shift() || pool[1].shift() || SHOCKS[Math.floor(rand(seed, day, 'rep') * SHOCKS.length)]
    seq.push([day, next.id, 1 + 0.45 * pace])
  })
  const shock = Object.fromEntries(seq.map(([day, id, sev]) => [day, { id, sev }]))
  // Board meets on day 4, then every 6 days
  let oi = 0, si = 0
  for (let day = 1; day <= days; day++) {
    const cards = [own[oi++ % own.length].id]
    if (!shock[day] && day > 1 && day % 2 === 0) cards.push(shared[si++ % shared.length].id)
    plan[day] = { cards, shock: shock[day] || null, board: day >= 4 && (day - 4) % 6 === 0 && day < days - 2 }
  }
  return plan
}
