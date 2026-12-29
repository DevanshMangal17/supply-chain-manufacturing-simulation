import { AlertTriangle, X } from 'lucide-react'
import { DEPT } from '../sim/config.js'
import { jobs, machines } from '../sim/floor.js'
import { status } from '../sim/scoring.js'
import { HEX, ICON, TXT } from './bits.jsx'
export default function Inspector({ zone, machine, s, r, role, onClose }) {
  const I = ICON[zone], list = machines(zone, s, r), q = jobs(zone, s, r), al = s.alarms.filter((a) => a.dept === zone), st = status(r.dept[zone])
  return (
    <aside key={zone} className="glass slidein thin-scroll absolute inset-y-2 right-2 z-20 w-[min(310px,calc(100%-16px))] overflow-y-auto rounded-xl p-4" aria-label={`${DEPT[zone].name} details`}>
      <div className="flex items-center gap-2"><I size={19} className="text-ice" aria-hidden /><h3 className="head text-[21px]">{DEPT[zone].name}</h3><button onClick={onClose} aria-label="Close details" className="-mr-2 ml-auto grid size-10 place-items-center rounded-lg text-dim hover:text-ink"><X size={18} /></button></div>
      <p className="text-[14px] text-dim">Health <b className={`num text-[17px] ${TXT[st]}`}>{Math.round(r.dept[zone])}</b>{zone !== role && <>, trust in you <b className="num text-[17px] text-ice">{Math.round(s.trust[zone])}</b></>}</p>
      <h4 className="mt-3 mb-1.5 text-[14px] font-semibold">Utilisation</h4>
      <ul className="space-y-2">{list.map((m) => { const c = m.down ? HEX.crit : m.util > 92 ? HEX.warn : HEX.ok; return (
        <li key={m.id} className={`rounded-md ${machine === m.id ? 'bg-ice/10 px-2 py-1 ring-1 ring-ice/50' : ''}`}><div className="flex justify-between text-[14px]"><span>{m.name}</span><span className="num text-[15px]">{m.util}%</span></div><div className="h-2 overflow-hidden rounded bg-floor"><div className="h-full rounded transition-[width] duration-700" style={{ width: `${m.util}%`, background: c }} /></div><div className="text-[13px] text-dim">{m.note}</div></li>) })}</ul>
      <h4 className="mt-3 mb-1 text-[14px] font-semibold">Active alarms</h4>
      {al.length ? <ul className="space-y-1">{al.map((a, i) => <li key={i} className={`flex gap-2 text-[14px] ${a.level === 'crit' ? 'text-crit' : 'text-warn'}`}><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />{a.msg}</li>)}</ul> : <p className="text-[14px] text-dim">None.</p>}
      <h4 className="mt-3 mb-1 text-[14px] font-semibold">Queued jobs</h4>
      {q.length ? <ul className="divide-y divide-line text-[14px]">{q.map((j, i) => <li key={i} className="flex justify-between gap-3 py-1"><span>{j.n}</span><span className="num text-[15px] text-dim">{j.q}</span></li>)}</ul> : <p className="text-[14px] text-dim">Queue is clear.</p>}
    </aside>
  )
}
