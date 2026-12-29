import { useState } from 'react'
import { ArrowRight, Dices, History } from 'lucide-react'
import { ROLES, KPI } from '../sim/kpis.js'
import { DEPTS, TARGET_SCORE } from '../sim/config.js'
import { Btn, ICON } from './bits.jsx'
import PlantFloor from './PlantFloor.jsx'

export default function Setup({ demo, onStart, resume, onResume, best }) {
  const [role, setRole] = useState('packaging'), [days, setDays] = useState(20), [seed, setSeed] = useState('PLANT-7')
  const R = ROLES[role]
  const order = ['stores', 'procurement', 'processing', 'packaging', 'quality', 'etp', 'admin']
  return (
    <main className="mx-auto flex min-h-full max-w-[1320px] flex-col px-4 pb-10 sm:px-8">
      <section className="relative grid items-center gap-2 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="relative z-10">
          <h1 className="head text-[clamp(36px,4.4vw,54px)]">Run one department. Keep the whole plant alive.</h1>
          <p className="mt-4 max-w-[46ch] text-[17px] text-dim">Plant 7 blends and bags specialty powders. Every call you make moves through seven departments. Some of it comes back.</p>
          <p className="mt-3 max-w-[46ch] text-[15px] text-dim">Finish with a plant score of {TARGET_SCORE} or more. Avoid a cash-out, a regulatory shutdown and an SLA breach.</p>
          {resume && <Btn kind="ghost" className="mt-5" onClick={onResume}><History size={17} />Resume day {resume.day} as {ROLES[resume.role].name}</Btn>}
        </div>
        <div className="pointer-events-none h-[min(60vw,400px)]" aria-hidden><PlantFloor s={demo.s} r={demo.r} bare onPick={() => {}} /></div>
      </section>
      <section className="mt-2" aria-label="Choose your role">
        <h2 className="head mb-3 text-2xl">Choose your desk</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7" role="radiogroup" aria-label="Role">
          {order.map((d) => { const I = ICON[d], on = d === role; return (
            <button key={d} role="radio" aria-checked={on} onClick={() => setRole(d)} className={`flex min-h-[92px] flex-col items-start justify-between rounded-xl border p-3 text-left transition-colors ${on ? 'border-ice bg-ice text-floor' : 'border-line bg-panel hover:border-ice/60 hover:bg-raise'}`}>
              <span className="flex w-full items-center justify-between"><I size={22} aria-hidden />{best?.[d] && <span className={`num text-[15px] ${on ? '' : 'text-dim'}`}>Best {best[d]}</span>}</span>
              <span className="text-[15px] leading-tight font-semibold">{ROLES[d].name}</span>
            </button>) })}
        </div>
      </section>
      <section key={role} className="glass rise mt-3 grid gap-6 rounded-2xl p-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h3 className="head text-[26px]">{R.name}</h3>
          <p className="mt-2 text-dim">{R.brief}</p>
          <p className="mt-3 font-medium">{R.hard}</p>
          <p className="mt-3 text-[14px] text-dim">You control: {R.owns.toLowerCase()}.</p>
        </div>
        <div>
          <h4 className="font-semibold">Primary KPIs</h4>
          <ul className="mt-2 space-y-1.5">{R.primary.map((k) => <li key={k} className="flex justify-between gap-3 border-b border-line pb-1.5"><span>{KPI[k].label}</span><span className="num text-[17px] text-ok">{KPI[k].good > KPI[k].bad ? 'at least' : 'at most'} {KPI[k].pre}{KPI[k].target}{KPI[k].unit}</span></li>)}</ul>
          <h4 className="mt-4 font-semibold">Secondary KPIs</h4>
          <p className="mt-1 text-dim">{R.secondary.map((k) => KPI[k].label).join(', ')}</p>
        </div>
        <div className="flex flex-col gap-4">
          <label className="block"><span className="flex justify-between font-semibold">Run length<span className="num text-[19px]">{days} days</span></span>
            <input id="run-days" type="range" min="15" max="30" value={days} onChange={(e) => setDays(+e.target.value)} className="mt-2 h-8 w-full accent-[#8fd0ea]" /><span className="block text-[13.5px] text-dim">{days < 18 ? 'Shorter runs are forgiving.' : days < 25 ? 'Standard difficulty.' : 'Long runs are hard. Buffers wear out.'}</span></label>
          <label className="block"><span className="font-semibold">Seed</span>
            <span className="mt-1 flex gap-2"><input id="run-seed" value={seed} maxLength={24} onChange={(e) => setSeed(e.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-floor px-3 text-[16px]" />
              <Btn kind="ghost" aria-label="Random seed" onClick={() => setSeed(`P7-${Math.floor(Math.random() * 9000 + 1000)}`)}><Dices size={19} /></Btn></span>
            <span className="mt-1 block text-[13.5px] text-dim">Same seed, same shocks. Good for replaying roles.</span></label>
          <Btn className="mt-auto" onClick={() => onStart({ role, days, seed: seed.trim() || 'PLANT-7' })}>Start day 1<ArrowRight size={18} /></Btn>
        </div>
      </section>
    </main>
  )
}
export { DEPTS }
