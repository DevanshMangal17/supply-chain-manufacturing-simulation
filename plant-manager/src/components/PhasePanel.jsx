import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, BookOpen, Check, Clock, Gavel, Handshake, Play, SlidersHorizontal, Zap } from 'lucide-react'
import { STANCES, CONSTRAINT_LABEL } from '../sim/content/huddle.js'
import { CARD } from '../sim/content/index.js'
import { PROJECTS, ANGLES } from '../sim/content/capex.js'
import { LEVERS } from '../sim/levers.js'
import { DEPT, P } from '../sim/config.js'
import { TERM } from '../sim/glossary.js'
import { support, SUPPORT_NEEDED } from '../sim/finance.js'
import { applyFx, comparePaths, landing, project } from '../state/gameReducer.js'
import { clone } from '../sim/engine.js'
import { hash } from '../sim/rng.js'
import { Btn, Delta, ICON, signed } from './bits.jsx'
import Waterfall from './Waterfall.jsx'

// Previews run the real engine three days ahead, with and without the option.
export function usePreview(g) {
  const base = useMemo(() => (g.s.over ? null : project(g.s)), [g.s])
  const memo = useMemo(() => new Map(), [g.s])
  return (key, label, mutate) => {
    if (!base) return null
    if (!memo.has(key)) { const s = clone(g.s); mutate(s); memo.set(key, { key, label, cmp: comparePaths(base, project(s)), trust: Object.fromEntries(Object.keys(s.trust).map((d) => [d, s.trust[d] - g.s.trust[d]])) }) }
    return memo.get(key)
  }
}
const Chip = ({ children, tone = 'text-dim bg-floor/60' }) => <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[13px] ${tone}`}>{children}</span>

function Option({ opt, s, on, done, dim, onHover, onLeave, onClick }) {
  const land = Math.round(landing(s, opt) * 100)
  return (
    <button disabled={done} aria-pressed={on} onMouseEnter={onHover} onFocus={onHover} onMouseLeave={onLeave} onBlur={onLeave} onClick={onClick}
      className={`block w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${on ? 'border-ice bg-ice/12' : 'border-line bg-floor/45 enabled:hover:border-ice/60 enabled:hover:bg-raise'} ${dim ? 'opacity-45' : ''}`}>
      <span className="flex items-start justify-between gap-2"><span className="font-semibold">{opt.label}</span>{on && <Check size={18} className="mt-0.5 shrink-0 text-ice" aria-hidden />}</span>
      <span className="block text-[14.5px] text-dim">{opt.note}</span>
      {(opt.asks || opt.fx.later) && <span className="mt-1.5 flex flex-wrap gap-1.5">
        {opt.asks && opt.asks !== s.role && <Chip tone={land < 90 ? 'bg-warn/12 text-warn' : 'bg-ice/12 text-ice'}><Handshake size={13} aria-hidden />Needs {DEPT[opt.asks].short}: lands at {land}%</Chip>}
        {opt.fx.later && <Chip><Clock size={13} aria-hidden />Something may follow in {[].concat(opt.fx.later)[0].in} days</Chip>}
      </span>}
    </button>
  )
}

export function Huddle({ g, prev, r, preview, hover, act }) {
  const m = g.minutes.at(-1), opts = STANCES[g.constraint], [i, set] = useState(null)
  const K = prev ? [['OTIF', r.otif - prev.otif, 1, 0], ['Yield', r.fpy - prev.fpy, 1, 1], ['Cash', r.cash - prev.cash, 1, 0], ['COD', r.cod - prev.cod, 0, 0], ['Fatigue', r.fatigue - prev.fatigue, 0, 0]] : []
  return (<>
    <h2 className="head text-[27px]">Day {g.s.day} huddle</h2>
    <p className="mt-0.5 font-medium text-warn">{CONSTRAINT_LABEL[g.constraint]}.</p>
    {K.length > 0 && <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[14px] text-dim">{K.map(([l, v, up, d]) => <span key={l} className="inline-flex items-center gap-1.5">{l}<Delta v={v} up={!!up} digits={d} /></span>)}</div>}
    <ul className="mt-3 space-y-2">{m.lines.map((l, k) => { const I = ICON[l.d]; return (
      <li key={k} className="rise flex gap-2.5" style={{ animationDelay: `${k * 45}ms` }}><span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-md ${l.hot ? 'bg-crit/18 text-crit' : 'bg-raise text-dim'}`}><I size={15} aria-hidden /></span><p className="leading-snug"><b className="font-semibold">{l.who}: </b><span className={l.hot ? 'text-ink' : 'text-dim'}>{l.t}</span>{l.cause && <span className="block text-[13.5px] text-warn">Follows from your call: {l.cause}</span>}</p></li>) })}</ul>
    <h3 className="mt-4 mb-2 font-semibold">Set your stance for today</h3>
    <div className="space-y-2">{opts.map((o, k) => <Option key={g.s.day + o.label} opt={o} s={g.s} on={i === k} onHover={() => hover(preview(`h${k}`, o.label, (s) => applyFx(s, o.fx, { scale: landing(g.s, o) })))} onLeave={() => hover(null)} onClick={() => { set(k); hover(preview(`h${k}`, o.label, (s) => applyFx(s, o.fx, { scale: landing(g.s, o) }))); act.cue('tick') }} />)}</div>
    <Foot><Btn className="w-full" disabled={i === null} onClick={() => act.send({ type: 'stance', i }, 'commit')}>{i === null ? 'Pick a stance' : 'Close the huddle'}<ArrowRight size={18} /></Btn></Foot>
  </>)
}
const Foot = ({ children }) => <div className="sticky -bottom-px z-10 -mx-4 mt-4 border-t border-line bg-panel px-4 py-3">{children}</div>

export function Decide({ g, preview, hover, act }) {
  const [pick, setPick] = useState({}), left = g.queue.filter((q) => g.chosen[q] === undefined), cur = left[0]
  const order = (id) => [0, 1, 2].sort((a, b) => hash(g.config.seed, g.s.day, id, a) - hash(g.config.seed, g.s.day, id, b))
  const role = g.config.role
  return (<>
    <h2 className="head text-[27px]">{left.length ? `${left.length} ${left.length === 1 ? 'decision' : 'decisions'} open` : 'Ready to run the day'}</h2>
    {g.queue.map((id) => {
      const c = CARD[id], done = g.chosen[id]
      if (done !== undefined) return <div key={id} className="mt-2 flex items-start gap-2 rounded-lg bg-floor/45 px-3 py-2 text-[14.5px]"><Check size={17} className="mt-0.5 shrink-0 text-ok" aria-hidden /><span><span className="text-dim">{c.title}: </span><b className="font-semibold">{c.opts[done].label}</b></span></div>
      if (id !== cur) return <div key={id} className="mt-2 rounded-lg border border-dashed border-line px-3 py-2 text-[14.5px] text-dim">Next: {c.title}</div>
      const p = pick[id]
      return (
        <article key={id} className={`rise mt-3 rounded-xl border p-3.5 ${c.shock ? 'border-crit/60 bg-crit/8' : 'border-line bg-deck'}`}>
          {c.shock && <p className="mb-1 inline-flex items-center gap-1.5 text-[14px] font-semibold text-crit"><Zap size={15} aria-hidden />Shock event{g.sev > 1.25 ? ', high severity' : ''}</p>}
          <h3 className="head text-[23px]">{c.title}</h3>
          <p className="mt-1 text-dim">{c.brief}</p>
          <div className="mt-3 space-y-2">{order(id).map((k) => { const o = c.opts[k], pv = () => preview(id + k, o.label, (s) => applyFx(s, o.fx, { scale: landing(g.s, o) })); return <Option key={k} opt={o} s={g.s} on={p === k} onHover={() => hover(pv())} onLeave={() => hover(p !== undefined ? preview(id + p, c.opts[p].label, (s) => applyFx(s, c.opts[p].fx, { scale: landing(g.s, c.opts[p]) })) : null)} onClick={() => { setPick({ ...pick, [id]: k }); hover(pv()); act.cue('tick') }} /> })}</div>
          <div className="mt-2"><button onClick={() => act.term(c.concept)} className="inline-flex min-h-9 items-center gap-1.5 text-left text-[14px] text-ice hover:underline"><BookOpen size={15} aria-hidden />{TERM[c.concept].term}</button></div>
        </article>)
    })}
    <section className="mt-4"><h3 className="mb-1 flex items-center gap-2 font-semibold"><SlidersHorizontal size={16} aria-hidden />Standing settings</h3><p className="mb-2 text-[14px] text-dim">These hold until you change them.</p>
      {LEVERS[role].map((l) => (
        <div key={l.id} className="mb-3"><div className="mb-1 flex justify-between gap-3 text-[14.5px]"><span>{l.label}</span><span className="text-right text-dim">{l.opts[g.s.levers[l.id]].note}</span></div>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-floor/70 p-1" role="radiogroup" aria-label={l.label}>{l.opts.map((o, k) => { const on = g.s.levers[l.id] === k, pv = () => preview(l.id + k, `${l.label}: ${o.label}`, (s) => { s.levers[l.id] = k }); return <button key={k} role="radio" aria-checked={on} onMouseEnter={() => !on && hover(pv())} onMouseLeave={() => hover(null)} onClick={() => act.send({ type: 'lever', id: l.id, v: k }, 'tick')} className={`min-h-10 rounded-md px-1 text-[14px] font-medium transition-colors ${on ? 'bg-ice text-floor' : 'text-dim hover:bg-raise hover:text-ink'}`}>{o.label}</button> })}</div></div>))}
    </section>
    <Foot>{cur ? <Btn className="w-full" disabled={pick[cur] === undefined} onClick={() => { act.send({ type: 'choose', card: cur, i: pick[cur] }, 'commit'); hover(null); act.top() }}>{pick[cur] === undefined ? 'Pick a response' : 'Commit decision'}<ArrowRight size={18} /></Btn>
      : g.board ? <div className="grid grid-cols-2 gap-2"><Btn kind="ghost" onClick={() => act.run()}>Skip the board</Btn><Btn onClick={() => act.send({ type: 'toBoard' }, 'tick')}><Gavel size={17} />CapEx board</Btn></div>
      : <Btn className="w-full" onClick={() => act.run()}><Play size={17} />Run day {g.s.day}</Btn>}</Foot>
  </>)
}

export function Capex({ g, act, hover, preview }) {
  const open = Object.keys(PROJECTS).filter((id) => !g.s.projects.some((p) => p.id === id))
  const [id, setId] = useState(open[0]), [angle, setAngle] = useState('savings')
  const v = useMemo(() => support(g.s, id, angle), [g.s, id, angle])
  const show = (x) => hover(preview('cx' + x, PROJECTS[x].name, (s) => { s.cash -= PROJECTS[x].cost * P.capexDownPayment; s.projects.push({ id: x, day: s.day, live: s.day }) }))
  const detail = (
    <section key={id} className="rise mt-1.5 mb-3 rounded-xl border border-line bg-deck p-3.5">
      <p className="text-[14.5px] text-dim">{v.note} <span className="text-faint">{v.src}</span></p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">{[['NPV, 5 years', `${v.npv < 0 ? '-' : ''}₹${Math.abs(v.npv).toFixed(0)} L`, v.npv > 0], ['Payback', v.payback > 60 ? 'Over 5 y' : `${v.payback.toFixed(1)} mo`, v.payback < 24], ['Return a year', `${v.roi.toFixed(0)}%`, v.roi > 30]].map(([l, x, ok]) => <div key={l} className="rounded-lg bg-floor/60 py-2"><dt className="text-[13.5px] text-dim">{l}</dt><dd className={`num text-[23px] leading-tight ${ok ? 'text-ok' : 'text-crit'}`}>{x}</dd></div>)}</dl>
      <p className="mt-2 text-[14px] text-dim">Yearly benefit ₹{v.annual.toFixed(0)} L: savings {v.save.toFixed(0)}, growth {v.growth.toFixed(0)}, loss avoided {v.avoided.toFixed(0)}. {v.cap > 0 && `${v.saleable.toFixed(1)} of ${v.cap} released tonnes a day can be sold right now.`}</p>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-floor/70 p-1" role="radiogroup" aria-label="Pitch angle">{Object.entries(ANGLES).map(([k, l]) => <button key={k} role="radio" aria-checked={angle === k} onClick={() => { setAngle(k); act.cue('tick') }} className={`min-h-11 rounded-md px-1 text-[13.5px] leading-tight font-medium ${angle === k ? 'bg-ice text-floor' : 'text-dim hover:bg-raise'}`}>{l}</button>)}</div>
      <div className="mt-3 flex items-center justify-between text-[14.5px]"><span>Board support</span><span className="num text-[18px]">{Math.round(v.total)} of {SUPPORT_NEEDED} needed</span></div>
      <div className="relative h-2.5 rounded bg-floor"><div className={`h-full rounded transition-[width] duration-500 ${v.ok ? 'bg-ok' : 'bg-warn'}`} style={{ width: `${v.total}%` }} /><i className="absolute -top-1 h-4.5 w-0.5 bg-ink" style={{ left: `${SUPPORT_NEEDED}%` }} /></div>
      <p className="mt-1.5 text-[13.5px] text-dim">{Object.entries(v.parts).slice(1).map(([k, x]) => `${k} ${signed(x)}`).join(', ')}</p>
      {v.block && <p className="mt-2 flex gap-2 text-[14.5px] text-warn"><AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden />{v.block}.</p>}
    </section>
  )
  if (g.capex) return (<>
    <h2 className="head text-[27px]">{g.capex.ok ? 'The board approved it' : 'The board declined'}</h2>
    <p className="mt-2 text-dim">{g.capex.name}. Support reached {Math.round(g.capex.total)} against {SUPPORT_NEEDED} needed. {g.capex.ok ? `It goes live in ${P.capexLead} days.` : g.capex.block ? `${g.capex.block}.` : 'Your groundwork carries into the next meeting.'}</p>
    <Foot><Btn className="w-full" onClick={() => act.run()}><Play size={17} />Run day {g.s.day}</Btn></Foot></>)
  return (<>
    <h2 className="head text-[27px]">CapEx boardroom</h2>
    <p className="text-dim">One pitch per meeting. ₹{g.s.capexLeft} L is left for the quarter. {P.capexDownPayment * 100}% is paid from cash today.</p>
    <div className="mt-3 space-y-1.5" role="radiogroup" aria-label="Project">{open.map((x) => { const a = support(g.s, x, angle), on = x === id; return (<div key={x}>
      <button role="radio" aria-checked={on} onMouseEnter={() => show(x)} onMouseLeave={() => hover(null)} onClick={() => { setId(x); show(x); act.cue('tick') }} className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left ${on ? 'border-ice bg-ice/12' : 'border-line bg-floor/45 hover:border-ice/60'} ${a.cost > g.s.capexLeft ? 'opacity-50' : ''}`}><span className="font-medium">{a.name}</span><span className="num shrink-0 text-[17px]">₹{a.cost} L</span></button>
      {on && detail}</div>) })}</div>
    <Foot><div className="grid grid-cols-2 gap-2"><Btn kind="ghost" onClick={() => act.run()}>Leave without a pitch</Btn><Btn disabled={!!v.block} onClick={() => act.send({ type: 'pitch', id, angle }, v.ok ? 'ok' : 'bad')}><Gavel size={17} />Pitch it</Btn></div></Foot>
  </>)
}

export function Running({ r, shift }) {
  const rows = [['Shift A, 06:00', `Blended ${(r.blended * 0.36).toFixed(0)} t, packed ${(r.packed * 0.35).toFixed(0)} t`], ['Shift B, 14:00', `Blended ${(r.blended * 0.7).toFixed(0)} t, packed ${(r.packed * 0.69).toFixed(0)} t`], ['Shift C, 22:00', `Blended ${r.blended.toFixed(0)} t, packed ${r.packed.toFixed(0)} t`]]
  return (<><h2 className="head text-[27px]">Day {r.day} is running</h2><ol className="mt-4 space-y-2.5">{rows.map(([a, b], i) => <li key={a} className={`rounded-lg border px-3.5 py-3 transition-all duration-300 ${shift > i ? 'border-ok/50 bg-ok/8' : shift === i ? 'border-ice bg-ice/12' : 'border-line opacity-45'}`}><div className="flex justify-between font-semibold">{a}{shift > i && <Check size={18} className="text-ok" aria-hidden />}</div><div className="text-[14.5px] text-dim">{shift >= i ? b : 'Waiting'}</div></li>)}</ol></>)
}

export function Settle({ g, r, prev, act }) {
  const al = g.s.alarms
  const rows = [['Orders shipped', `${r.shipped.toFixed(0)} of ${r.demand.toFixed(0)} t`, r.otif >= 90], ['Backlog', `${r.backlog.toFixed(0)} t`, r.backlog < 5], ['Stock: resin, WIP, finished', `${r.rm.toFixed(0)}, ${r.wip.toFixed(0)}, ${r.fg.toFixed(0)} t`, r.tts > 1.5], ['Outlet COD', `${r.cod.toFixed(0)} mg/L`, r.cod <= 250], ['Compliance', r.compliance.toFixed(0), r.compliance >= 60]]
  return (<>
    <div className="flex items-end justify-between gap-3"><h2 className="head text-[27px]">Day {r.day} settled</h2><div className="flex items-center gap-2"><span className="num text-[30px] leading-none">{r.score.toFixed(0)}</span>{prev && <Delta v={r.score - prev.score} up digits={1} />}</div></div>
    <h3 className="mt-3 font-semibold">Cash for the day</h3>
    <Waterfall key={r.day} r={r} />
    <dl className="mt-1 divide-y divide-line">{rows.map(([l, v, ok]) => <div key={l} className="flex justify-between py-1.5"><dt className="text-dim">{l}</dt><dd className={`num text-[18px] ${ok ? '' : 'text-crit'}`}>{v}</dd></div>)}</dl>
    {al.length > 0 && <ul className="mt-3 space-y-1.5">{al.slice(0, 6).map((a, i) => <li key={i} className={`flex gap-2 text-[14.5px] ${a.level === 'crit' ? 'text-crit' : 'text-warn'}`}><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden /><span><b className="font-semibold">{DEPT[a.dept].short}: </b>{a.msg}</span></li>)}</ul>}
    {g.s.over && <p className={`mt-3 rounded-lg p-3 font-medium ${g.s.over.type === 'done' ? 'bg-ok/12' : 'bg-crit/15'}`}>{g.s.over.title}. {g.s.over.msg}</p>}
    <Foot><Btn className="w-full" onClick={() => act.send({ type: 'next' }, 'commit')}>{g.s.over ? 'Open the run report' : `Go to day ${g.s.day}`}<ArrowRight size={18} /></Btn></Foot>
  </>)
}
