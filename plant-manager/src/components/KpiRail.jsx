import { KPI, ROLES, fmtKpi, kpiScore, kpiStatus } from '../sim/kpis.js'
import { DEPT, DEPTS } from '../sim/config.js'
import { Delta, Gauge, Spark } from './bits.jsx'
export default function KpiRail({ s, r, prev, role, onTerm }) {
  const { primary, secondary } = ROLES[role], h = s.history
  const pctT = (k) => ((k.target - k.bad) / (k.good - k.bad)) * 100
  return (
    <section className="grid gap-x-5 gap-y-3 border-t border-line bg-deck px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_210px]" aria-label="Your KPIs">
      <div className="flex justify-center gap-3">
        {primary.map((id) => <button key={id} onClick={() => onTerm(KPI[id].concept)} title="Open the formula" className="rounded-lg px-1 hover:bg-raise/60"><Gauge pct={kpiScore(id, r, s)} target={pctT(KPI[id])} st={kpiStatus(id, r, s)} value={fmtKpi(id, KPI[id].get(r, s)).replace(' mg/L', '')} label={KPI[id].label} /></button>)}
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-1 self-center lg:grid-cols-4 lg:gap-x-4 xl:grid-cols-2 2xl:grid-cols-4">
        {secondary.map((id) => { const k = KPI[id], st = kpiStatus(id, r, s), v = k.get(r, s); return (
          <button key={id} onClick={() => onTerm(k.concept)} className="min-w-0 rounded-lg px-1.5 py-1 text-left hover:bg-raise/60">
            <span className="block truncate text-[13.5px] text-dim">{k.label}</span>
            <span className="flex items-center gap-2"><span className={`num text-[22px] leading-tight whitespace-nowrap ${st === 'crit' ? 'text-crit' : st === 'warn' ? 'text-warn' : ''}`}>{fmtKpi(id, v)}</span>{prev && h.length > 1 && <Delta v={v - k.get(prev, s)} up={k.good > k.bad} digits={k.digits} />}</span>
            <Spark data={h.slice(-12).map((x) => k.get(x, s))} st={st} w={104} h={22} />
          </button>) })}
      </div>
      <div className="max-xl:hidden" aria-label="Trust in you"><div className="mb-1 text-[13.5px] font-semibold">Trust in you</div>
        <ul className="space-y-[3px]">{DEPTS.filter((d) => d !== role).map((d) => { const t = s.trust[d]; return <li key={d} className="grid grid-cols-[84px_1fr_22px] items-center gap-2 text-[13px] text-dim"><span>{DEPT[d].short}</span><span className="h-1.5 rounded bg-raise"><i className={`block h-full rounded transition-[width] duration-500 ${t < 40 ? 'bg-crit' : t < 52 ? 'bg-warn' : 'bg-ice'}`} style={{ width: `${t}%` }} /></span><span className="num text-right text-[14px] text-ink">{Math.round(t)}</span></li> })}</ul>
      </div>
    </section>
  )
}
