import { play, finalScore } from './bots.mjs'
import { DEPTS, TARGET_SCORE } from '../src/sim/config.js'
const N = +(process.argv[2] || 12), days = +(process.argv[3] || 20)
const conf = [['middle', {}], ['random', {}], ['random', { capex: true }], ['first', {}], ['last', {}], ['worst', {}], ['look', { levers: true, capex: true }]]
console.log('role'.padEnd(12), conf.map((c) => c[0].padStart(20)).join(''))
for (const role of DEPTS) {
  const row = conf.map(([p, o]) => {
    const f = {}; let sc = 0, win = 0
    for (let i = 0; i < N; i++) { const g = play({ role, seed: 'b' + i, days }, p, o); const s = finalScore(g.s); sc += s; const T = { done: 'd', cash: 'C', shutdown: 'R', sla: 'S' }[g.s.over.type]; if (g.s.over.type === 'done' && s >= TARGET_SCORE) win++; f[T] = (f[T] || 0) + 1 }
    return `${(sc / N).toFixed(0)} w${Math.round((100 * win) / N)}% ${Object.entries(f).map(([k, v]) => k + v).join('')}`.padStart(20)
  })
  console.log(role.padEnd(12), row.join(''))
}
