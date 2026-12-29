import { BookOpen, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { ROLES } from '../sim/kpis.js'
import { TARGET_SCORE } from '../sim/config.js'
import { Delta, ICON, TXT, useGlide } from './bits.jsx'
import { status } from '../sim/scoring.js'
export default function TopBar({ g, s, r, prev, muted, onMute, onReset, onHelp }) {
  const I = ICON[g.config.role], score = useGlide(r.score), cash = useGlide(s.cash)
  const day = Math.min(g.config.days, s.history.length + (g.phase === 'settle' || g.phase === 'report' ? 0 : 1))
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line bg-deck px-4 py-2 sm:px-5">
      <div className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-lg bg-ice text-floor"><I size={20} aria-hidden /></span><div className="leading-tight"><div className="font-semibold">{ROLES[g.config.role].name}</div><div className="text-[13px] text-dim">Seed {g.config.seed}</div></div></div>
      <div className="min-w-[130px]"><div className="flex items-baseline justify-between gap-3"><span className="text-[13.5px] text-dim">Day</span><span className="num text-[19px]">{day} of {g.config.days}</span></div><div className="mt-0.5 h-1.5 overflow-hidden rounded bg-raise"><div className="h-full rounded bg-ice transition-[width] duration-700" style={{ width: `${(100 * day) / g.config.days}%` }} /></div></div>
      <div className="min-w-[170px]"><div className="flex items-baseline gap-2"><span className="text-[13.5px] text-dim">Plant score</span><span className={`num text-[26px] leading-none ${TXT[status(r.score)]}`}>{score.toFixed(0)}</span>{prev && <Delta v={r.score - prev.score} up digits={1} />}</div>
        <div className="relative mt-1 h-1.5 rounded bg-raise"><div className={`h-full rounded ${r.score >= 70 ? 'bg-ok' : r.score >= 45 ? 'bg-warn' : 'bg-crit'}`} style={{ width: `${score}%` }} /><i className="absolute -top-0.5 h-2.5 w-0.5 bg-ink" style={{ left: `${TARGET_SCORE}%` }} title={`Target ${TARGET_SCORE}`} /></div></div>
      <div className="leading-tight"><span className="text-[13.5px] text-dim">Cash </span><span className={`num text-[22px] ${s.cash < 60 ? 'text-crit' : s.cash < 110 ? 'text-warn' : ''}`}>₹{cash.toFixed(0)} L</span><div className="text-[13px] text-dim">Working capital ₹{r.wc.toFixed(0)} L</div></div>
      <div className="leading-tight max-xl:hidden"><span className="text-[13.5px] text-dim">CapEx left </span><span className="num text-[19px]">₹{s.capexLeft} L</span><div className="text-[13px] text-dim">{s.projects.length ? `${s.projects.length} approved` : 'None approved'}</div></div>
      <div className="ml-auto flex gap-1.5">
        {[[onHelp, BookOpen, 'Glossary and formulas'], [onMute, muted ? VolumeX : Volume2, muted ? 'Turn sound on' : 'Turn sound off'], [onReset, RotateCcw, 'Leave this run']].map(([f, Ic, t]) => <button key={t} onClick={f} title={t} aria-label={t} className="grid size-11 place-items-center rounded-lg border border-line text-dim hover:border-ice/60 hover:text-ink"><Ic size={18} /></button>)}
      </div>
    </header>
  )
}
