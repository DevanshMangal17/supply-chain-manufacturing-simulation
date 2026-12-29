import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { gameReducer, newGame, project, finalScore } from './state/gameReducer.js'
import { initialUi, uiReducer } from './state/uiReducer.js'
import { cue } from './lib/audio.js'
import { load, save } from './lib/store.js'
import { DEPTS } from './sim/config.js'
import Setup from './components/Setup.jsx'
import TopBar from './components/TopBar.jsx'
import PlantFloor from './components/PlantFloor.jsx'
import Inspector from './components/Inspector.jsx'
import KpiRail from './components/KpiRail.jsx'
import DependencyWeb from './components/DependencyWeb.jsx'
import Drawer from './components/Drawer.jsx'
import Report from './components/Report.jsx'
import { Capex, Decide, Huddle, Running, Settle, usePreview } from './components/PhasePanel.jsx'

const STEPS = [['huddle', 'Huddle'], ['decide', 'Decide'], ['capex', 'Board'], ['run', 'Run'], ['settle', 'Close']]
const DEMO = (() => { const g = newGame({ role: 'packaging', seed: 'demo', days: 20 }); return { s: g.s, r: project(g.s, 1)[0] } })()
// A saved run is only its setup and actions. The engine rebuilds the rest.
const rebuild = (sv) => sv.actions.reduce(gameReducer, newGame(sv.config))

function reducer(st, a) {
  if (a.type === 'boot') return { config: a.config, actions: a.actions || [], g: a.actions ? rebuild(a) : newGame(a.config) }
  if (a.type === 'quit') return { config: null, actions: [], g: null }
  const g = gameReducer(st.g, a)
  return g === st.g ? st : { ...st, g, actions: [...st.actions, a] }
}

export default function App() {
  const [st, dispatch] = useReducer(reducer, { config: null, actions: [], g: null })
  const [ui, dispatchUi] = useReducer(uiReducer, initialUi)
  const [stored, setStored] = useState(load), [confirm, setConfirm] = useState(false)
  const { g } = st

  useEffect(() => {
    const h = window.claude?.hot
    h?.ready?.((d) => { if (d?.config && !g) dispatch({ type: 'boot', ...d }) })
  }, []) // eslint-disable-line
  const cur = useRef(st); cur.current = st
  useEffect(() => { window.claude?.hot?.snapshot?.(() => ({ config: cur.current.config, actions: cur.current.actions })) }, [])
  useEffect(() => {
    if (!g) return
    if (g.phase === 'report') {
      const F = Math.round(finalScore(g.s)), best = { ...(load().best || {}) }
      if (g.s.over.type === 'done') best[g.config.role] = Math.max(best[g.config.role] || 0, F)
      save({ run: null, best }); setStored(load())
    } else save({ run: { config: st.config, actions: st.actions, day: g.s.day } })
  }, [st, g])

  if (!g) {
    const run = stored.run
    return <Setup demo={DEMO} best={stored.best} resume={run && run.actions?.length ? { day: Math.min(run.day, run.config.days), role: run.config.role } : null}
      onResume={() => { try { dispatch({ type: 'boot', ...run }) } catch { save({ run: null }); setStored(load()) } }} onStart={(config) => { dispatchUi({ type: 'reset' }); dispatch({ type: 'boot', config }) }} />
  }
  if (g.phase === 'report') return <Report g={g} onAgain={() => { dispatchUi({ type: 'reset' }); dispatch({ type: 'boot', config: g.config }) }} onRole={() => dispatch({ type: 'quit' })} />
  return <Desk {...{ g, ui, dispatch, dispatchUi, confirm, setConfirm }} onQuit={() => { setConfirm(false); setStored(load()); dispatch({ type: 'quit' }) }} />
}

function Desk({ g, ui, dispatch, dispatchUi, confirm, setConfirm, onQuit }) {
  const [shift, setShift] = useState(-1), before = useRef(g), panel = useRef(null), seen = useRef(false)
  const running = ui.running
  if (!running && g.phase !== 'settle') before.current = g
  const shown = running ? before.current : g // totals wait for the shift to finish
  const h = g.s.history
  const calm = useMemo(() => (h.length ? null : project(g.s, 1)[0]), [g.s, h.length])
  const live = h.at(-1) || calm
  const sh = shown.s.history, r = sh.at(-1) || calm || live, prev = sh.at(-2)
  const preview = usePreview(g)
  const { muted } = ui

  const send = useCallback((a, c) => { dispatch(a); if (c) cue(c, muted) }, [dispatch, muted])
  const act = { send, top: () => panel.current?.scrollTo?.({ top: 0, behavior: 'smooth' }), cue: (c) => cue(c, muted), term: (t) => dispatchUi({ type: 'drawer', tab: 'glossary', term: t }), run: () => { cue('shift', muted); dispatchUi({ type: 'running', on: true }); setShift(0); dispatch({ type: 'run' }) } }
  useEffect(() => {
    if (!running) return
    const fast = window.matchMedia('(prefers-reduced-motion: reduce)').matches, T = fast ? 120 : 850
    const ids = [1, 2, 3].map((k) => setTimeout(() => setShift(k), T * k)); ids.push(setTimeout(() => dispatchUi({ type: 'running', on: false }), T * 3 + 200))
    return () => ids.forEach(clearTimeout)
  }, [running, dispatchUi])
  // Stamps land once the shift is over
  useEffect(() => {
    if (running) return
    if (!g.stamps.length) { dispatchUi({ type: 'stamp', stamps: [] }); return }
    dispatchUi({ type: 'stamp', stamps: g.stamps.slice(0, 3) }); cue(g.stamps[0].kind, muted)
    const t = setTimeout(() => dispatchUi({ type: 'stamp', stamps: [] }), 3200)
    return () => clearTimeout(t)
  }, [g.stamps, running]) // eslint-disable-line
  const phase = running ? 'run' : g.phase
  useEffect(() => { dispatchUi({ type: 'phase' }); panel.current?.scrollTo?.(0, 0)
    if (window.innerWidth < 1024 && seen.current) (phase === 'run' ? document.documentElement : panel.current?.parentElement)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    seen.current = true }, [phase, g.s.day, dispatchUi])
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') { dispatchUi({ type: 'zone', zone: null }); if (ui.drawer) dispatchUi({ type: 'drawer', tab: ui.drawer }) } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [ui.drawer, dispatchUi])
  const hover = useCallback((p) => dispatchUi({ type: 'hover', preview: p }), [dispatchUi])
  const role = g.config.role, props = { g, r, prev, preview, hover, act }
  const clock = running ? ['06:00', '14:00', '22:00', '06:00'][Math.max(0, shift)] : g.phase === 'huddle' ? '07:30' : g.phase === 'settle' ? '06:00' : g.phase === 'capex' ? '11:00' : '09:00'

  return (
    <div className="flex min-h-full flex-col lg:h-full">
      <TopBar g={shown} s={shown.s} r={r} prev={prev} muted={muted} onMute={() => dispatchUi({ type: 'mute' })} onReset={() => setConfirm(true)} onHelp={() => dispatchUi({ type: 'drawer', tab: 'glossary' })} />
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1.62fr)_minmax(390px,1fr)]">
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="relative min-h-0 flex-1 overflow-hidden max-lg:h-[min(66vw,520px)] max-lg:min-h-[330px] max-lg:flex-none">
            <div className="thin-scroll h-full overflow-x-auto"><div className="h-full max-sm:w-[680px]"><PlantFloor s={running ? g.s : shown.s} r={running ? live : r} running={running} zone={ui.zone} onPick={(zone, machine) => { dispatchUi({ type: 'zone', zone, machine }); cue('tick', muted) }} /></div></div>
            <div className="pointer-events-none absolute top-3 right-4 text-right leading-none"><div className="num text-[34px]">{clock}</div><div className="mt-1 text-[14px] text-dim">{running ? `Shift ${'ABC'[Math.min(2, Math.max(0, shift))]} running` : 'Showing the last full day'}</div></div>
            <ul className="pointer-events-none absolute bottom-3 left-4 space-y-0.5 text-[13.5px] text-dim max-sm:hidden">{[['bg-ok', 'Flowing'], ['bg-warn', 'Slow or strained'], ['bg-crit', 'Blocked or down']].map(([c, t]) => <li key={t} className="flex items-center gap-2"><i className={`h-1 w-5 rounded ${c}`} />{t}</li>)}</ul>
            {ui.zone && <Inspector zone={ui.zone} machine={ui.machine} s={shown.s} r={r} role={role} onClose={() => dispatchUi({ type: 'zone', zone: null })} />}
            <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-4" aria-live="assertive">{ui.stamps.map((x, i) => <div key={x.id} className={`stamp head rounded-lg border-4 bg-floor/85 px-6 py-2 text-[clamp(26px,3.4vw,44px)] ${x.kind === 'ok' ? 'border-ok text-ok' : 'border-crit text-crit'}`} style={{ animationDelay: `${i * 260}ms` }}>{x.text}</div>)}</div>
          </div>
          <KpiRail s={shown.s} r={r} prev={prev} role={role} onTerm={act.term} />
        </div>
        <div className="flex min-h-0 min-w-0 flex-col border-line bg-panel lg:border-l">
          <ol className="flex border-b border-line px-4 text-[14px]" aria-label="Day phases">{STEPS.filter(([k]) => k !== 'capex' || g.board).map(([k, l]) => <li key={k} aria-current={phase === k ? 'step' : undefined} className={`flex-1 border-b-2 py-2 text-center font-medium ${phase === k ? 'border-ice text-ink' : 'border-transparent text-faint'}`}>{l}</li>)}</ol>
          <div className="glass mx-3 mt-3 rounded-xl px-3 pt-2 pb-1.5 max-lg:sticky max-lg:top-0 max-lg:z-20" style={{ background: '#141e25' }}><div className="mx-auto max-w-[460px] lg:max-w-[min(460px,52vh)]"><DependencyWeb s={shown.s} r={r} preview={running ? null : ui.hover} role={role} /></div></div>
          <div ref={panel} className="thin-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-4" key={phase + g.s.day}>
            {phase === 'run' ? <Running r={live} shift={shift} /> : phase === 'huddle' ? <Huddle {...props} /> : phase === 'decide' ? <Decide {...props} /> : phase === 'capex' ? <Capex {...props} /> : <Settle {...props} />}
          </div>
        </div>
      </div>
      <Drawer g={shown} r={r} ui={ui} dispatchUi={dispatchUi} />
      {confirm && <div className="fixed inset-0 z-50 grid place-items-center bg-floor/75 p-4" role="dialog" aria-modal="true" aria-label="Leave this run"><div className="glass sheet max-w-sm rounded-2xl p-5" style={{ background: '#17222a' }}><h2 className="head text-[25px]">Leave this run?</h2><p className="mt-1 text-dim">It stays saved. You can resume from the start screen.</p><div className="mt-4 flex gap-2"><button autoFocus onClick={() => setConfirm(false)} className="min-h-11 flex-1 rounded-lg border border-line font-semibold hover:bg-raise">Keep playing</button><button onClick={onQuit} className="min-h-11 flex-1 rounded-lg bg-ice font-semibold text-floor">Leave</button></div></div></div>}
    </div>
  )
}
export { DEPTS }
