import { EDGES } from '../sim/causal.js'
import { DEPT, DEPTS } from '../sim/config.js'
import { status } from '../sim/scoring.js'
import { HEX, signed } from './bits.jsx'
const POS = { procurement: [62, 52], stores: [196, 40], processing: [336, 52], packaging: [458, 112], quality: [352, 186], etp: [206, 186], admin: [70, 160] }
const PAIRS = Object.values(EDGES.reduce((m, e) => { const k = e.from + e.to; (m[k] ||= { from: e.from, to: e.to, ids: [] }).ids.push(e.id); return m }, {}))
function curve([x1, y1], [x2, y2], r = 27) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, b = 15
  const cx = (x1 + x2) / 2 + nx * b, cy = (y1 + y2) / 2 + ny * b
  const u = (ax, ay, bx, by, d) => { const l = Math.hypot(bx - ax, by - ay); return [ax + ((bx - ax) / l) * d, ay + ((by - ay) / l) * d] }
  const a = u(x1, y1, cx, cy, r), z = u(x2, y2, cx, cy, r + 5)
  return `M${a.map((n) => n.toFixed(1))} Q${cx.toFixed(1)},${cy.toFixed(1)} ${z.map((n) => n.toFixed(1))}`
}
// Idle: shows live strain. With a preview: shows which links and teams an option helps or hurts.
export default function DependencyWeb({ s, r, preview, role }) {
  const pv = preview?.cmp
  const tr = pv ? Object.entries(preview.trust).filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) : []
  const facts = pv ? [[pv.cash, 0.5, `cash ${pv.cash >= 0 ? '+' : '-'}₹${Math.abs(pv.cash).toFixed(0)} L`], [pv.shipped, 0.5, `shipped ${signed(pv.shipped)} t`], [pv.fpy, 0.05, `yield ${signed(pv.fpy, 1)} pts`], [pv.cod, 0.5, `COD ${signed(pv.cod)}`]].filter(([v, t]) => Math.abs(v) >= t).map((x) => x[2]) : []
  return (
    <div>
      <svg viewBox="0 0 520 232" className="block w-full" role="img" aria-label="Cross-department dependency web">
        <defs>{Object.entries({ ok: HEX.ok, crit: HEX.crit, warn: HEX.warn, idle: '#41555f' }).map(([k, c]) => <marker key={k} id={`ar-${k}`} viewBox="0 0 8 8" refX="5" refY="4" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto"><path d="M0,0.6 L7,4 L0,7.4 Z" fill={c} /></marker>)}</defs>
        {PAIRS.map((p) => {
          const live = Math.max(...p.ids.map((i) => r.acts?.[i] ?? 0))
          const d = pv ? p.ids.reduce((a, i) => (Math.abs(pv.edges[i]) > Math.abs(a) ? pv.edges[i] : a), 0) : 0
          const on = pv ? Math.abs(d) > 0.02 : live > 0.18
          const k = pv ? (on ? (d > 0 ? 'crit' : 'ok') : 'idle') : on ? (live > 0.5 ? 'crit' : 'warn') : 'idle'
          return <path key={p.from + p.to} d={curve(POS[p.from], POS[p.to])} fill="none" stroke={k === 'idle' ? '#41555f' : HEX[k]} strokeWidth={on ? 2 + Math.min(3.2, (pv ? Math.abs(d) * 7 : live * 2.6)) : 1.3} opacity={on ? 1 : pv ? 0.3 : 0.7} markerEnd={`url(#ar-${k})`} className={on ? 'edge-live' : ''} style={{ transition: 'opacity .2s, stroke .2s' }} />
        })}
        {DEPTS.map((d) => {
          const [x, y] = POS[d], st = status(r.dept[d]), v = pv?.dept[d] ?? 0, moved = pv && Math.abs(v) > 0.6
          const c = moved ? (v > 0 ? HEX.ok : HEX.crit) : HEX[st], dt = pv ? preview.trust[d] : 0, t = s.trust[d] + dt, C = 2 * Math.PI * 25
          return (
            <g key={d} opacity={pv && !moved && Math.abs(dt) < 0.5 && d !== role ? 0.5 : 1} style={{ transition: 'opacity .2s' }}>
              {d !== role && <><circle cx={x} cy={y} r="25" fill="none" stroke="#22323c" strokeWidth="3" /><circle cx={x} cy={y} r="25" fill="none" stroke={Math.abs(dt) >= 0.5 ? (dt > 0 ? HEX.ok : HEX.crit) : '#8fd0ea'} strokeWidth="3" strokeDasharray={`${(t / 100) * C} ${C}`} transform={`rotate(-90 ${x} ${y})`} style={{ transition: 'stroke-dasharray .5s' }} /></>}
              <circle cx={x} cy={y} r="19.5" fill={d === role ? '#8fd0ea' : '#111a20'} stroke={c} strokeWidth="2.5" />
              <text x={x} y={y + 5.5} textAnchor="middle" className="num" fontSize="16" fill={d === role ? '#0b1115' : moved ? c : '#e9f0f3'}>{moved ? signed(v) : Math.round(r.dept[d])}</text>
              <text x={x} y={y + 41} textAnchor="middle" fontSize="13.5" fontWeight="500" fill={d === role ? '#8fd0ea' : '#a3b4be'} stroke="#141e25" strokeWidth="3.5" paintOrder="stroke">{DEPT[d].short}</text>
            </g>
          )
        })}
      </svg>
      <p className="min-h-[42px] border-t border-line/70 px-1 pt-1.5 text-[13.5px] leading-snug text-dim" aria-live="polite">
        {pv ? <><b className="font-semibold text-ink">{preview.label}.</b> {facts.length ? `In 3 days, before new shocks: ${facts.join(', ')}.` : 'No measurable output change in 3 days.'}{tr.length > 0 && <> Trust: {tr.map(([d, v], i) => <span key={d} className={v > 0 ? 'text-ok' : 'text-crit'}>{i ? ', ' : ''}{DEPT[d].short} {signed(v)}</span>)}.</>}</> : 'Numbers are department health. Blue rings are trust in you. Hover or tap an option to see who it helps or hurts.'}
      </p>
    </div>
  )
}
