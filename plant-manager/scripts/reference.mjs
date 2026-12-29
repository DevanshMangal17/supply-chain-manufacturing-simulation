// Writes docs/REFERENCE.md from the live engine tables so the note cannot drift from the code.
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { GLOSSARY, ASSUMPTIONS } from '../src/sim/glossary.js'
import { EDGES, TAGS } from '../src/sim/causal.js'
import { DEPT, DEPTS, WEIGHTS } from '../src/sim/config.js'
import { PILLAR, ROLES, KPI } from '../src/sim/kpis.js'
import { PROJECTS } from '../src/sim/content/capex.js'
import { LEVERS } from '../src/sim/levers.js'
const row = (a) => `| ${a.join(' | ')} |`
const table = (h, rows) => [row(h), row(h.map(() => '---')), ...rows.map(row)].join('\n')
const tag = (s) => (s === 'A' ? '[Assumption]' : s)
const L = (id) => `${KPI[id].label} (${KPI[id].good > KPI[id].bad ? 'min' : 'max'} ${KPI[id].pre}${KPI[id].target}${KPI[id].unit})`
const out = `# Reference note

Generated from the engine by \`npm run reference\`. Items marked [Assumption] are game balancing, not course material.

## 1. Concepts taken from the folder

${table(['Term', 'Formula or idea', 'Use in the game', 'Source'], GLOSSARY.map((g) => [g.term, g.formula, g.use, tag(g.src)]))}

Numbers taken directly from the Gharzi Chemicals case: 6 blenders (2 dedicated, 4 variant), 22 hours a day, 26 days a month, 96 changeovers a month, 3.5 h to 1.8 h changeover, 85 kg to 45 kg loss, ₹14,000 to ₹9,000 cleaning cost, ₹110/kg material, ₹18/kg contribution, ₹9 L monthly effluent cost, ₹41 L project cost. The 10-day DSO follows the cash-to-cash example in the planning slides.

## 2. [Assumption] parameters

${table(['Parameter', 'Value'], ASSUMPTIONS)}

Also [Assumption]: all option effects and sizes, trust changes, KPI targets, shock severities, and every CapEx project except the changeover redesign.

## 3. Dependency matrix

Rows cause, columns feel the effect.

${table(['From / to', ...DEPTS.map((d) => DEPT[d].short)], DEPTS.map((a) => [`**${DEPT[a].short}**`, ...DEPTS.map((b) => (a === b ? '-' : EDGES.filter((e) => e.from === a && e.to === b).map((e) => TAGS[e.id]).join(', ')))]))}

### Causal weights

${table(['From', 'To', 'Driver', 'Effect', 'Weight', 'Unit', 'Basis'], EDGES.map((e) => [DEPT[e.from].short, DEPT[e.to].short, e.driver, e.effect, e.w, e.unit, tag(e.src)]))}

Edges with weight 1 are structural: the stage function limits output directly.

## 4. Roles

${table(['Role', 'Primary KPIs', 'Secondary KPIs', 'Standing settings'], Object.entries(ROLES).map(([k, r]) => [r.name, r.primary.map(L).join('; '), r.secondary.map((x) => KPI[x].label).join('; '), LEVERS[k].map((l) => l.label).join('; ')]))}

## 5. Plant score

${table(['Category', 'Weight', 'Measured by'], Object.entries(WEIGHTS).map(([k, w]) => [PILLAR[k][0], `${w * 100}%`, PILLAR[k][1]]))}

The six categories follow the Supply Chain Planning guide. The weights are [Assumption].

## 6. CapEx projects

${table(['Project', 'Cost', 'Base saving a year', 'Capacity released', 'Basis'], Object.values(PROJECTS).map((p) => [p.name, `₹${p.cost} L`, `₹${p.save} L`, p.cap ? `${p.cap} t a day` : 'None', p.src]))}

Released capacity earns contribution only for tonnes that the next stage can handle and the market will take.
${existsSync('docs/balance.txt') ? `\n## 7. Balance check\n\nAverage final score, win rate and endings (d = finished, C = cash-out, R = regulatory shutdown, S = SLA breach) for scripted players on 20-day runs. Columns: middle option always, random, random with CapEx, first option, last option, worst option, look-ahead player with settings and CapEx.\n\n\`\`\`\n${readFileSync('docs/balance.txt', 'utf8').trimEnd()}\n\`\`\`\n` : ''}`
writeFileSync('docs/REFERENCE.md', out)
console.log('docs/REFERENCE.md written')
