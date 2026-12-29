import { useEffect, useRef, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChevronDown, FileText, LineChart as LC, Network, Search, SquareFunction, TriangleRight } from 'lucide-react'
import { ASSUMPTIONS, GLOSSARY } from '../sim/glossary.js'
import { CONSTRAINT_LABEL } from '../sim/content/huddle.js'
import { EDGES } from '../sim/causal.js'
import { TAGS } from '../sim/causal.js'
import { DEPT, DEPTS, WEIGHTS } from '../sim/config.js'
import { KPI, PILLAR, ROLES } from '../sim/kpis.js'

const TABS = [['minutes', 'Huddle log', FileText], ['trends', 'KPI trends', LC], ['matrix', 'Dependencies', Network], ['glossary', 'Glossary and formulas', SquareFunction], ['assume', 'Assumptions', TriangleRight]]
export const chartTip = { contentStyle: { background: '#0e171d', border: '1px solid #2a3b47', borderRadius: 8, fontSize: 14 }, labelStyle: { color: '#a3b4be' }, itemStyle: { color: '#e9f0f3' } }
export const axis = { tick: { fill: '#a3b4be', fontSize: 12.5 }, tickLine: false, axisLine: { stroke: '#2a3b47' } }

function Trends({ g, r0 }) {
  const h = g.s.history, role = ROLES[g.config.role]
  const ids = [...new Set([...role.primary, ...role.secondary, 'otif', 'cash', 'cod', 'fpy'])].slice(0, 8)
  if (!h.length) return <p className="text-dim">Run the first day to start the trends.</p>
  const S = [{ id: 'score', label: 'Plant score', target: 75, get: (x) => x.score, d: 0 }, ...ids.map((id) => ({ id, label: KPI[id].label + (KPI[id].unit.trim() || KPI[id].pre ? ` (${(KPI[id].pre + KPI[id].unit).trim()})` : ''), target: KPI[id].target, get: (x) => KPI[id].get(x, g.s), d: KPI[id].digits }))].filter((x) => x.id !== 'trust')
  return (<div className="grid gap-x-7 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">{S.map((k) => (
    <figure key={k.id}><figcaption className="mb-1 flex justify-between text-[14px]"><b className="font-semibold">{k.label}</b><span className="text-dim">Target {k.target}</span></figcaption>
      <div className="h-[132px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={h.map((x) => ({ day: x.day, v: +k.get(x).toFixed(k.d) }))} margin={{ top: 6, right: 8, left: -6, bottom: 0 }}>
        <CartesianGrid stroke="#1f2d37" vertical={false} /><XAxis dataKey="day" {...axis} minTickGap={18} /><YAxis {...axis} axisLine={false} width={48} domain={['auto', 'auto']} tickCount={4} tickFormatter={(v) => +v.toFixed(1)} />
        <ReferenceLine y={k.target} stroke="#a3b4be" strokeDasharray="4 4" ifOverflow="extendDomain" /><Tooltip {...chartTip} labelFormatter={(d) => `Day ${d}`} formatter={(v) => [v, k.label]} />
        <Line dataKey="v" stroke="#8fd0ea" strokeWidth={2} dot={h.length < 3 ? { r: 3 } : false} activeDot={{ r: 5 }} isAnimationActive={false} /></LineChart></ResponsiveContainer></div></figure>))}</div>)
}
function Matrix() {
  const [cell, setCell] = useState('packagingquality')
  const at = (a, b) => EDGES.filter((e) => e.from === a && e.to === b), sel = EDGES.filter((e) => e.from + e.to === cell)
  return (<div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <div className="thin-scroll overflow-x-auto"><table className="w-full min-w-[760px] border-collapse text-[14px]"><thead><tr><th className="p-2 text-left font-medium text-dim">Cause, across to effect</th>{DEPTS.map((d) => <th key={d} className="p-2 font-medium text-dim">{DEPT[d].short}</th>)}</tr></thead>
      <tbody>{DEPTS.map((a) => <tr key={a} className="border-t border-line"><th className="p-2 text-left font-semibold">{DEPT[a].short}</th>{DEPTS.map((b) => { const n = at(a, b).length; return <td key={b} className="p-1 text-center">{a === b ? <span className="text-faint">-</span> : n ? <button aria-label={`${DEPT[a].short} to ${DEPT[b].short}`} onClick={() => setCell(a + b)} className={`min-h-11 w-full rounded-md px-1 text-[13px] leading-tight font-medium ${cell === a + b ? 'bg-ice text-floor' : n > 1 ? 'bg-crit/30' : 'bg-warn/22'}`}>{at(a, b).map((e) => TAGS[e.id]).join(', ')}</button> : null}</td> })}</tr>)}</tbody></table></div>
    <div className="space-y-3">{sel.map((e) => <div key={e.id} className="rounded-lg bg-floor/50 p-3"><p className="font-semibold">{e.driver}</p><p className="text-dim">{e.effect}</p><p className="mt-1 text-[14px]">Weight <span className="num text-[17px]">{e.w}</span> {e.unit}</p><p className="mt-1 text-[14px] text-dim">{e.why}</p><p className="mt-1 text-[13.5px] text-faint">{e.src === 'A' ? '[Assumption]' : e.src}</p></div>)}</div></div>)
}
function Glossary({ g, r, term }) {
  const [q, setQ] = useState(''), ref = useRef(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'center' }) }, [term])
  const list = GLOSSARY.filter((x) => (x.term + x.formula + x.use + x.src).toLowerCase().includes(q.toLowerCase()))
  return (<div><label className="relative mb-4 block max-w-sm"><Search size={17} className="absolute top-3.5 left-3 text-dim" aria-hidden /><input id="glossary-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms" aria-label="Search terms" className="min-h-11 w-full rounded-lg border border-line bg-floor pr-3 pl-9 text-[16px]" /></label>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{list.map((x) => <article key={x.id} ref={x.id === term ? ref : null} className={`rounded-lg p-3.5 ${x.id === term ? 'bg-ice/12 ring-1 ring-ice' : 'bg-floor/50'}`}><h4 className="font-semibold">{x.term}</h4><p className="num mt-0.5 text-[17px] text-ice">{x.formula}</p><p className="mt-1 text-[14.5px] text-dim">{x.use}</p>{x.live && <p className="mt-1.5 text-[14.5px]">{g.s.history.length ? 'Yesterday' : 'Day 1 forecast'}: {x.live(r, g.s)}</p>}<p className="mt-1.5 text-[13.5px] text-faint">{x.src === 'A' ? '[Assumption] Not covered in the folder' : x.src}</p></article>)}</div>{!list.length && <p className="text-dim">No term matches that search.</p>}</div>)
}
export default function Drawer({ g, r, ui, dispatchUi }) {
  const tab = ui.drawer
  return (
    <div className="relative border-t border-line bg-deck">
      <nav className="thin-scroll flex gap-1 overflow-x-auto px-3 py-1" aria-label="Reference drawer">{TABS.map(([k, l, I]) => <button key={k} aria-expanded={tab === k} onClick={() => dispatchUi({ type: 'drawer', tab: k })} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-[14.5px] font-medium ${tab === k ? 'bg-raise text-ink' : 'text-dim hover:text-ink'}`}><I size={16} aria-hidden />{l}</button>)}</nav>
      {tab && <section className="glass sheet thin-scroll absolute inset-x-0 bottom-full z-40 max-h-[min(68vh,620px)] overflow-y-auto rounded-t-2xl p-5" style={{ background: 'rgb(20 30 37 / .985)' }}>
        <button onClick={() => dispatchUi({ type: 'drawer', tab })} aria-label="Close drawer" className="sticky top-0 z-10 float-right -mt-2 -mr-2 grid size-11 place-items-center rounded-lg bg-raise text-dim hover:text-ink"><ChevronDown size={20} /></button>
        {tab === 'minutes' && <ol className="space-y-5">{[...g.minutes].reverse().map((m) => <li key={m.day}><h4 className="font-semibold">Day {m.day}: {CONSTRAINT_LABEL[m.constraint].toLowerCase()}</h4><ul className="mt-1 text-[14.5px] text-dim">{m.lines.map((l, i) => <li key={i}><b className="font-semibold text-ink">{l.who}: </b>{l.t}</li>)}</ul>{m.stance && <p className="mt-1 text-[14.5px] text-ice">Stance: {m.stance}</p>}{m.calls?.map((c, i) => <p key={i} className="text-[14.5px] text-ice">{c}</p>)}</li>)}</ol>}
        {tab === 'trends' && <Trends g={g} />}
        {tab === 'matrix' && <Matrix />}
        {tab === 'glossary' && <Glossary g={g} r={r} term={ui.term} />}
        {tab === 'assume' && <div className="grid gap-6 lg:grid-cols-2"><div><h4 className="mb-2 font-semibold">[Assumption] added for game balance</h4><dl className="divide-y divide-line">{ASSUMPTIONS.map(([k, v]) => <div key={k} className="grid grid-cols-[130px_1fr] gap-3 py-1.5 text-[14.5px]"><dt className="font-medium">{k}</dt><dd className="text-dim">{v}</dd></div>)}</dl></div>
          <div><h4 className="mb-2 font-semibold">How the plant score is built</h4><dl className="divide-y divide-line">{Object.entries(WEIGHTS).map(([k, w]) => <div key={k} className="grid grid-cols-[150px_44px_1fr] gap-3 py-1.5 text-[14.5px]"><dt className="font-medium">{PILLAR[k][0]}</dt><dd className="num text-[17px]">{w * 100}%</dd><dd className="text-dim">{PILLAR[k][1]}</dd></div>)}</dl><p className="mt-3 text-[14.5px] text-dim">Final score is half the run average and half the last five days. A failed run is scaled down by the days it missed.</p></div></div>}
      </section>}
    </div>
  )
}
