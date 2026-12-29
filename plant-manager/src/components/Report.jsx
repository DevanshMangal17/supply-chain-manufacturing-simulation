import { useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, RotateCcw, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { finalScore } from '../state/gameReducer.js'
import { analyseOne, chain, top3 } from '../sim/butterfly.js'
import { roleScore, PILLAR, ROLES, KPI, fmtKpi, kpiStatus } from '../sim/kpis.js'
import { TARGET_SCORE } from '../sim/config.js'
import { Btn, signed, TXT } from './bits.jsx'
import { axis, chartTip } from './Drawer.jsx'

const nameOf = (x) => (x.type === 'stance' ? `Huddle stance: ${x.label}` : x.type === 'pitch' ? `CapEx: ${x.title}` : `${x.title}: ${x.label}`)
export default function Report({ g, onAgain, onRole }) {
  const [rows, setRows] = useState([]), [n, setN] = useState(0), total = g.log.length
  // Replays run in small slices so the page stays responsive.
  useEffect(() => {
    let i = 0, live = true; const out = []
    const step = () => { if (!live) return; const t0 = performance.now(); while (i < total && performance.now() - t0 < 24) out.push(analyseOne(g.config, g.log, g, i++)); setN(i); if (i < total) setTimeout(step, 0); else setRows(top3(out)) }
    const id = setTimeout(step, 80)
    return () => { live = false; clearTimeout(id) }
  }, [g, total])
  const s = g.s, h = s.history, F = finalScore(s), R = roleScore(g.config.role, s), done = s.over.type === 'done', win = done && F >= TARGET_SCORE
  const top = rows.slice(0, 3), made = rows.filter((x) => x.impact > 0.15).slice(0, 5), broke = rows.filter((x) => x.impact < -0.15).slice(0, 5)
  const role = ROLES[g.config.role], last = h.at(-1)
  const avg = (k) => h.reduce((a, x) => a + x.pillars[k], 0) / h.length
  return (
    <main className="mx-auto max-w-[1180px] px-4 py-8 sm:px-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <section>
          <h1 className="head text-[clamp(34px,4.6vw,52px)]">{win ? (F >= 85 ? 'Benchmark plant' : 'Target met') : done ? 'Survived, below target' : s.over.title}</h1>
          <p className="mt-2 text-[17px] text-dim">{done ? `${h.length} days as ${role.name}. The plant needed ${TARGET_SCORE}.` : s.over.msg}</p>
          <div className="mt-5 flex items-end gap-8"><div><div className={`num text-[84px] leading-[.85] ${win ? 'text-ok' : done ? 'text-warn' : 'text-crit'}`}>{F.toFixed(0)}</div><div className="mt-2 text-dim">Final plant score</div></div><div><div className="num text-[44px] leading-[.9]">{R.toFixed(0)}</div><div className="mt-2 text-dim">Your department KPIs</div></div></div>
          <dl className="mt-5 divide-y divide-line">{[...role.primary, ...role.secondary].map((k) => <div key={k} className="flex justify-between py-1.5"><dt className="text-dim">{KPI[k].label}, last day</dt><dd className={`num text-[18px] ${TXT[kpiStatus(k, last, s)]}`}>{fmtKpi(k, KPI[k].get(last, s))}</dd></div>)}</dl>
          <div className="mt-5 flex flex-wrap gap-2"><Btn onClick={onAgain}><RotateCcw size={17} />Same seed, same role</Btn><Btn kind="ghost" onClick={onRole}><Users size={17} />Change role</Btn></div>
        </section>
        <section>
          <h2 className="head text-[25px]">Plant score by day</h2>
          <div className="mt-2 h-[240px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={h.map((x) => ({ day: x.day, score: +x.score.toFixed(1) }))} margin={{ top: 14, right: 14, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#1f2d37" vertical={false} /><XAxis dataKey="day" type="number" domain={[1, h.length]} {...axis} allowDecimals={false} /><YAxis domain={[0, 100]} {...axis} axisLine={false} ticks={[0, 25, 50, 75, 100]} />
            <ReferenceLine y={TARGET_SCORE} stroke="#a3b4be" strokeDasharray="4 4" label={{ value: `Target ${TARGET_SCORE}`, fill: '#a3b4be', fontSize: 13, position: 'insideTopLeft', dy: 4 }} /><Tooltip {...chartTip} labelFormatter={(d) => `Day ${d}`} />
            <Line dataKey="score" name="Plant score" stroke="#8fd0ea" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            {top.map((x, i) => <ReferenceDot key={i} x={x.day} y={Math.max(8, h[x.day - 1].score - 17 * top.slice(0, i).filter((t) => t.day === x.day).length)} r={12} fill={x.impact > 0 ? '#34d399' : '#f4516c'} stroke="#0b1115" strokeWidth={3} label={{ value: i + 1, fill: '#0b1115', fontSize: 14, fontWeight: 600 }} />)}</LineChart></ResponsiveContainer></div>
          <h3 className="mt-4 mb-1 font-semibold">Run average by category</h3>
          <ul className="grid gap-x-8 gap-y-1.5 sm:grid-cols-2">{Object.entries(PILLAR).map(([k, [l]]) => { const v = avg(k); return <li key={k} className="text-[14.5px]"><div className="flex justify-between"><span className="text-dim">{l}</span><span className="num text-[17px]">{v.toFixed(0)}</span></div><div className="h-2 rounded bg-raise"><div className={`h-full rounded ${v >= 70 ? 'bg-ok' : v >= 45 ? 'bg-warn' : 'bg-crit'}`} style={{ width: `${v}%` }} /></div></li> })}</ul>
        </section>
      </div>
      <section className="mt-10">
        <h2 className="head text-[34px]">Butterfly effect log</h2>
        <p className="max-w-[75ch] text-dim">Each decision was replayed with the other options while everything else stayed the same. The gap in final score is what that one call was worth.</p>
        {n < total || !rows.length ? <div className="mt-4 max-w-md"><div className="mb-1 flex justify-between text-[14.5px]"><span>Replaying decisions</span><span className="num">{n} of {total}</span></div><div className="h-2 rounded bg-raise"><div className="h-full rounded bg-ice" style={{ width: `${(100 * n) / Math.max(1, total)}%` }} /></div></div> : (<>
          <ol className="mt-5 grid gap-4 lg:grid-cols-3">{top.map((x, i) => { const c = chain(x), I = c.good ? TrendingUp : TrendingDown; return (
            <li key={i} className={`rise flex flex-col rounded-2xl p-5 ${c.good ? 'bg-ok/10' : 'bg-crit/12'}`} style={{ animationDelay: `${i * 120}ms` }}>
              <div className="flex items-start justify-between gap-3"><span className="text-dim">Day {x.day}, {c.good ? 'made the run' : 'hurt the run'}</span><span className={`num inline-flex items-center gap-1 text-[30px] leading-none ${c.good ? 'text-ok' : 'text-crit'}`}><I size={20} aria-hidden />{signed(x.impact, 1)}</span></div>
              <h3 className="head mt-2 text-[23px]">{i + 1}. {nameOf(x)}</h3>
              {x.averted.length > 0 && <p className="mt-2 font-medium">{x.averted.length > 1 ? 'Both other options lead to' : 'Another option leads to'} {x.averted[0]}{x.averted[1] ? ` or ${x.averted[1]}` : ''}.</p>}
              {x.altered && <p className="mt-2 font-medium text-warn">Any other option would have changed how the run ended.</p>}
              {c.links.length > 0 && <ul className="mt-3 space-y-1.5 text-[14.5px]">{c.links.map((l, k) => <li key={k} className="flex gap-2"><ArrowRight size={16} className={`mt-0.5 shrink-0 ${l.more ? 'text-crit' : 'text-ok'}`} aria-hidden /><span><b className="font-semibold">{l.from} to {l.to}: </b><span className="text-dim">{l.effect.toLowerCase()} {l.more ? 'worsened' : 'eased'}</span></span></li>)}</ul>}
              <p className="mt-3 text-[14.5px]">{c.facts.length ? c.facts.map((f, k) => <span key={k}><span className="whitespace-nowrap">{f}</span>{k < c.facts.length - 1 ? ', ' : ''}</span>) : 'Small shifts across many KPIs'}.</p>
              {c.depts.length > 0 && <p className="mt-auto pt-3 text-[14.5px] text-dim">Department health: {c.depts.map((d) => `${d.name} ${signed(d.v, 1)}`).join(', ')}.</p>}
            </li>) })}</ol>
          <div className="mt-8 grid gap-8 md:grid-cols-2">{[['Decisions that helped most', made], ['Decisions that cost most', broke]].map(([t, l]) => <div key={t}><h3 className="mb-1 font-semibold">{t}</h3>{l.length ? <ul className="divide-y divide-line">{l.map((x, i) => <li key={i} className="grid grid-cols-[52px_1fr_50px] gap-2 py-2 text-[14.5px]"><span className="text-dim">Day {x.day}</span><span>{nameOf(x)}</span><span className={`num text-right text-[17px] ${x.impact > 0 ? 'text-ok' : 'text-crit'}`}>{signed(x.impact, 1)}</span></li>)}</ul> : <p className="text-dim">None above the noise.</p>}</div>)}</div></>)}
      </section>
    </main>
  )
}
