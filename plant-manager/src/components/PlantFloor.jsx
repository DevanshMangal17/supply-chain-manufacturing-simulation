import { useEffect, useMemo, useRef } from 'react'
import { Box, Cyl, Face, Slab, line, pt } from './iso.jsx'
import { machines } from '../sim/floor.js'
import { DEPT } from '../sim/config.js'
import { status } from '../sim/scoring.js'

export const TONE = { ok: '#34d399', warn: '#f5a524', crit: '#f4516c' }
const ZONES = {
  procurement: { x: -3.5, y: 0.5, w: 2.5, d: 3 }, stores: { x: 0, y: 0, w: 3.7, d: 4 }, processing: { x: 4.7, y: 0, w: 5.4, d: 4 }, packaging: { x: 11.1, y: 0, w: 5, d: 4 },
  admin: { x: 0, y: 5.5, w: 3.2, d: 3 }, etp: { x: 4.7, y: 5.5, w: 4.9, d: 3 }, quality: { x: 10.6, y: 5.5, w: 2.7, d: 3 },
}
const STEEL = ['#5a7382', '#3e525e', '#2d3e48']
const CARD = ['#c7a06a', '#a07c4b', '#7f6039']
const BLUE = ['#7fa9bd', '#577f93', '#41626f']
// Conveyor runs. load reads throughput in tonnes, cap is the free-flowing rate.
const RUNS = [
  { id: 'in', p: [[-1.6, 2.6], [1, 2.6]], load: (r) => r.arrived || 0, bad: (r) => r.dock > 45, c: BLUE },
  { id: 'rm', p: [[3.2, 2.9], [5.3, 2.9]], load: (r) => r.blended, bad: (r) => r.starveRM > 3, c: BLUE },
  { id: 'wip', p: [[9.6, 2.9], [11.8, 2.9]], load: (r) => r.packed, bad: (r) => r.starveWIP > 3 || r.blocked > 3, c: ['#d9c48f', '#b09c67', '#8c7b4f'] },
  { id: 'pk', p: [[12.2, 3.5], [12.2, 6]], load: (r) => r.packed, bad: (r) => r.hold > 14 || r.labq > 8, c: CARD },
  { id: 'fg', p: [[12.8, 7.6], [15, 7.6]], load: (r) => r.shipped, bad: (r) => r.otif < 75, c: CARD },
]
const lineBad = (r, run) => (run.bad(r) ? '#f4516c' : run.load(r) < 45 && run.id !== 'in' ? '#f5a524' : '#34d399')

const st0 = (r, d) => status(r.dept[d])
function Z({ id, r, zone, onPick, children }) {
  const z = ZONES[id], st = st0(r, id)
  return (
    <g className="zone" role="button" tabIndex={0} aria-label={`${DEPT[id].name}, open details`} onClick={() => onPick(id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(id))}>
      <Slab {...z} stroke={zone === id ? '#8fd0ea' : TONE[st]} fill={zone === id ? '#263844' : st === 'crit' ? '#2c2129' : '#1b2831'} />
      {children}
    </g>
  )
}
function Belt({ id, r, running, crates }) {
  const R = RUNS.find((x) => x.id === id)
  const { p: [a, b], c } = R, col = lineBad(r, R), along = a[1] === b[1]
  return (
    <g>
      <Box x={Math.min(a[0], b[0]) - (along ? 0 : 0.28)} y={Math.min(a[1], b[1]) - (along ? 0.28 : 0)} z={0.08} w={along ? Math.abs(b[0] - a[0]) : 0.56} d={along ? 0.56 : Math.abs(b[1] - a[1])} h={0.13} c={['#2a3943', '#1e2a32', '#18232a']} />
      <path d={line([...a, 0.215], [...b, 0.215])} stroke={col} strokeWidth="2.4" className="edge-live" style={{ animationDuration: `${R.bad(r) ? 3 : running ? 0.35 : 0.9}s` }} fill="none" />
      {[0, 1, 2].map((i) => (
        <g key={i} ref={(el) => { crates.current[`${id}${i}`] = el }}>
          <polygon points="0,-20 12,-13 0,-6 -12,-13" fill={c[0]} /><polygon points="-12,-13 0,-6 0,6 -12,-1" fill={c[1]} /><polygon points="12,-13 0,-6 0,6 12,-1" fill={c[2]} />
        </g>
      ))}
    </g>
  )
}

function Label({ zone, name, value, st, x, y, z, count, onPick }) {
  const [cx, cy] = pt(x, y, z)
  const w = Math.max(name.length * 8.2, value.length * 7.8) + 26
  return (
    <g onClick={onPick} className="zone" transform={`translate(${cx - w / 2},${cy - 42})`}>
      <path d={`M${w / 2},42 L${w / 2},54`} stroke={TONE[st]} strokeWidth="1.5" />
      <rect width={w} height="42" rx="7" fill="#0e171d" fillOpacity=".93" stroke={TONE[st]} strokeOpacity=".75" strokeWidth="1.3" />
      <circle cx="12" cy="14" r="4" fill={TONE[st]} />
      <text x="21" y="18.5" fontSize="14.5" fontWeight="600" fill="#e9f0f3">{name}</text>
      <text x="12" y="35" fontSize="14.5" className="num" fill="#a3b4be">{value}</text>
      {count > 0 && (
        <g transform={`translate(${w - 2},2)`}>
          <circle r="9" fill={TONE.crit} className="ring" />
          <circle r="10" fill="#c22c49" stroke="#0e171d" strokeWidth="2" />
          <text textAnchor="middle" y="4.6" fontSize="13" fontWeight="600" fill="#fff">{count}</text>
        </g>
      )}
    </g>
  )
}

export default function PlantFloor({ s, r, running, zone, onPick, bare }) {
  const crates = useRef([]), speeds = useRef({}), raf = useRef(0)
  const m = useMemo(() => Object.fromEntries(['processing', 'packaging', 'etp'].map((z) => [z, machines(z, s, r)])), [s, r])
  const st = (d) => status(r.dept[d]), zp = { r, zone, onPick }
  const alarms = (d) => s.alarms.filter((a) => a.dept === d && a.level === 'crit').length || (s.alarms.some((a) => a.dept === d) ? 1 : 0)

  // Crate positions are written straight to the DOM so React never renders per frame.
  for (const run of RUNS) speeds.current[run.id] = run.bad(r) ? 0.05 : Math.min(1.2, run.load(r) / 62) * 0.24
  const boost = useRef(1); boost.current = running ? 3.2 : 1
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const N = 3, phase = {}, vel = {}
    let last = performance.now()
    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t
      if (!document.hidden) for (const run of RUNS) {
        vel[run.id] = (vel[run.id] ?? 0.1) + ((speeds.current[run.id] * boost.current) - (vel[run.id] ?? 0.1)) * dt * 2.5
        phase[run.id] = ((phase[run.id] ?? 0) + vel[run.id] * dt) % 1
        const [a, b] = run.p
        for (let i = 0; i < N; i++) {
          const el = crates.current[`${run.id}${i}`]; if (!el) continue
          const k = (phase[run.id] + i / N) % 1
          const [x, y] = pt(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0.24)
          el.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`)
          el.style.opacity = k < 0.08 ? k / 0.08 : k > 0.92 ? (1 - k) / 0.08 : 1
        }
      }
      if (!still) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [])

  const racks = Math.round(Math.min(1, s.rm / 330) * 24)
  const water = r.cod > 250 ? '#b8505f' : r.cod > 228 ? '#b98b3a' : '#3f9e8d'
  const pick = (z, i) => (e) => { e.stopPropagation(); onPick(z, i) }
  const lines = m.packaging
  const val = {
    procurement: `Goodwill ${Math.round(s.goodwill)}`, stores: `${r.tts.toFixed(1)} days cover`, processing: `${Math.round(r.blended)} t, OEE ${Math.round(r.oeeProc)}%`, packaging: `${Math.round(r.packed)} t, OEE ${Math.round(r.oeePack)}%`,
    admin: `Fatigue ${Math.round(s.fatigue)}`, etp: `COD ${Math.round(r.cod)}, tank ${Math.round(r.tankPct)}%`, quality: `Yield ${r.fpy.toFixed(1)}%`,
  }
  return (
    <svg viewBox="0 0 1000 716" className="h-full w-full overflow-visible" role="group" aria-label="Plant floor">
      <defs>
        <linearGradient id="steel"><stop offset="0" stopColor="#3a4d59" /><stop offset=".3" stopColor="#8aa2b0" /><stop offset=".62" stopColor="#546b79" /><stop offset="1" stopColor="#2b3b45" /></linearGradient>
        <linearGradient id="glx"><stop offset="0" stopColor="#2c5562" /><stop offset=".3" stopColor="#7fc0d0" /><stop offset=".62" stopColor="#437a88" /><stop offset="1" stopColor="#214049" /></linearGradient>
        <linearGradient id="conc"><stop offset="0" stopColor="#3d4d55" /><stop offset=".4" stopColor="#75878f" /><stop offset="1" stopColor="#2e3c44" /></linearGradient>
        <linearGradient id="hot"><stop offset="0" stopColor="#5b2532" /><stop offset=".35" stopColor="#d3617a" /><stop offset="1" stopColor="#47202a" /></linearGradient>
        <radialGradient id="pool" cx=".5" cy=".45" r=".6"><stop offset="0" stopColor="#1a2832" /><stop offset="1" stopColor="#0b1115" /></radialGradient>
        <pattern id="grid" width="38.1" height="22" patternUnits="userSpaceOnUse"><path d="M0,11 L19.05,0 L38.1,11 L19.05,22 Z" fill="none" stroke="#1a272f" strokeWidth="1" /></pattern>
      </defs>
      {!bare && <><rect x="-600" width="2200" height="716" fill="url(#pool)" /><rect x="-600" width="2200" height="716" fill="url(#grid)" /></>}

      {/* Inbound gate */}
      <Z id="procurement" {...zp}>
        <g>
          <Box x={-3.1} y={2.2} z={0.18} w={1.55} d={0.75} h={0.85} c={['#d5e0e5', '#a9b9c1', '#84959e']} /><Box x={-1.5} y={2.24} z={0.14} w={0.45} d={0.66} h={0.62} c={['#6fb4cf', '#4b8ba3', '#386b7f']} />
          <Face x={-1.05} y={2.33} z={0.4} w={0.48} h={0.26} side="right" fill="#12222b" />
          {[-2.8, -2.0, -1.3].map((x) => <circle key={x} cx={pt(x, 2.98, 0.13)[0]} cy={pt(x, 2.98, 0.13)[1]} r="6" fill="#0a0f12" stroke="#5d717d" strokeWidth="1.6" />)}
        </g>
        <Box x={-3.2} y={0.8} w={0.9} d={0.8} h={0.8} c={STEEL} /><Face x={-3.05} y={1.6} z={0.3} w={0.55} h={0.3} fill="#f2d58a" />
      </Z>
      <Belt id="in" r={r} running={running} crates={crates} />
      {/* Stores: racking fills with stock */}
      <Z id="stores" {...zp}>
        {[0.35, 1.25].map((ry, row) => (
          <g key={ry}>{[0, 1, 2, 3].map((i) => <Box key={i} x={0.35 + i * 0.75} y={ry} w={0.05} d={0.5} h={1.55} c={['#e08a3c', '#b56a28', '#8f531e']} />)}
            {Array.from({ length: 12 }, (_, i) => { const n = row * 12 + i; const lv = Math.floor(i / 6), col = i % 6; return n < racks ? <Box key={i} x={0.42 + Math.floor(col / 2) * 0.75 + (col % 2) * 0.33} y={ry + 0.06} z={0.05 + lv * 0.72} w={0.29} d={0.4} h={0.44} c={n % 5 === 2 ? BLUE : CARD} /> : null })}
            {[0, 0.68, 1.42].map((z) => <Box key={z} x={0.35} y={ry + 0.46} z={z} w={2.3} d={0.05} h={0.06} c={['#e08a3c', '#b56a28', '#8f531e']} />)}
          </g>
        ))}
        {Array.from({ length: Math.min(4, Math.ceil(s.dock / 22)) }, (_, i) => <Box key={i} x={0.25 + i * 0.5} y={3.35} w={0.4} d={0.42} h={0.5} c={['#e7b35a', '#bd8a36', '#946a27']} />)}
        <Box x={2.95} y={0.9} z={0.08} w={0.42} d={0.7} h={0.42} c={['#f0b23c', '#c48a22', '#9c6c17']} /><Box x={3} y={0.95} z={0.5} w={0.32} d={0.36} h={0.5} c={['#24343e', '#1b2932', '#152027']} />
      </Z>
      <Belt id="rm" r={r} running={running} crates={crates} />
      {/* Six blenders */}
      <Z id="processing" {...zp}>
        {m.processing.map((b, i) => {
          const x = 5.55 + (i % 3) * 1.6, y = 0.85 + Math.floor(i / 3) * 1.45
          return (
            <g key={i} onClick={pick('processing', i)}>
              <Cyl x={x} y={y} z={0} r={0.3} h={0.35} id="conc" top="#3d4f5a" rim="#3d4f5a" />
              <Cyl x={x} y={y} z={0.3} r={0.52} h={0.98} id={b.down ? 'hot' : i < 2 ? 'glx' : 'steel'} top={b.down ? '#7c3345' : i < 2 ? '#4d8796' : '#5d7685'} rim={b.down ? '#f4516c' : i < 2 ? '#a8dbe6' : '#a5bac5'}>
                {(cx, cy, rx, ry) => (
                  <g transform={`translate(${cx},${cy}) scale(1,${(ry / rx).toFixed(3)})`}>
                    <circle r={rx * 0.72} fill="#101b21" />
                    <g className={b.down ? '' : 'paddle'} style={{ animationDuration: `${(240 / Math.max(25, b.util)) / (running ? 2.4 : 1)}s` }}><circle r={rx * 0.7} fill="none" /><rect x={-rx * 0.62} y="-2.6" width={rx * 1.24} height="5.2" rx="2" fill={b.down ? '#f4516c' : '#d9e6ec'} /><rect x="-2.6" y={-rx * 0.62} width="5.2" height={rx * 1.24} rx="2" fill={b.down ? '#f4516c' : '#90a9b6'} /></g>
                  </g>
                )}
              </Cyl>
            </g>
          )
        })}
      </Z>
      <Belt id="wip" r={r} running={running} crates={crates} />
      {/* Packaging lines */}
      <Z id="packaging" {...zp}>
        {[0, 1, 2].map((i) => {
          const y = 0.4 + i * 0.98, l = lines[i]
          if (!l) return <g key={i} opacity=".55"><path d={`${line([11.7, y, 0], [15.6, y, 0], [15.6, y + 0.6, 0], [11.7, y + 0.6, 0])} Z`} fill="none" stroke="#4a606e" strokeDasharray="6 6" strokeWidth="1.5" /><text x={pt(13.5, y + 0.5)[0]} y={pt(13.5, y + 0.5)[1]} fontSize="13" fill="#7d909c" textAnchor="middle" transform={`rotate(30 ${pt(13.5, y + 0.5).join(' ')})`}>Space for Line 3</text></g>
          const c = l.down ? ['#b04a5e', '#863546', '#642734'] : ['#6e8b9b', '#4a626f', '#354853']
          return (
            <g key={i} onClick={pick('packaging', i)}>
              <Box x={11.6} y={y} z={0.12} w={4.1} d={0.6} h={0.16} c={['#26353f', '#1b2830', '#152027']} />
              {[0, 1, 2, 3, 4].map((k) => <Box key={k} x={13.3 + k * 0.48} y={y + 0.15} z={0.28} w={0.26} d={0.3} h={0.3} c={l.down && k > 1 ? ['#6f6350', '#584e3f', '#443c31'] : CARD} />)}
              <Box x={11.75} y={y - 0.03} z={0.28} w={0.55} d={0.66} h={1.02} c={c} /><Box x={12.45} y={y - 0.03} z={0.28} w={0.62} d={0.66} h={0.62} c={c} />
              <Face x={12.55} y={y + 0.635} z={0.42} w={0.42} h={0.3} fill={l.down ? '#f4516c' : '#0f2b2a'} /><Face x={11.85} y={y + 0.635} z={0.86} w={0.34} h={0.26} fill={l.down ? '#f4516c' : '#34d399'} opacity=".85" />
              <Box x={11.95} y={y + 0.2} z={1.3} w={0.12} d={0.12} h={0.2} c={l.down ? ['#ff8296', '#f4516c', '#c22c49'] : ['#8ff0c8', '#34d399', '#1f9e6f']} />
            </g>
          )
        })}
      </Z>
      <Belt id="pk" r={r} running={running} crates={crates} />
      {/* Admin block and power */}
      <Z id="admin" {...zp}>
        <Box x={0.4} y={5.9} w={1.55} d={1.6} h={1.75} c={['#6d8391', '#45596a', '#32444f']} />
        {[0.35, 0.8, 1.25].map((z) => [0, 1, 2].map((i) => <Face key={`${z}${i}`} x={0.52 + i * 0.47} y={7.5} z={z} w={0.32} h={0.26} fill={(i + Math.round(z * 4)) % 4 === 0 ? '#22333d' : '#f6dc9a'} opacity={r.powerLost > 2 ? 0.25 : 0.95} />))}
        {[0.35, 0.8, 1.25].map((z) => [0, 1, 2].map((i) => <Face key={`r${z}${i}`} side="right" x={1.95} y={6.02 + i * 0.48} z={z} w={0.32} h={0.26} fill={(i + Math.round(z * 3)) % 3 === 0 ? '#1d2c35' : '#cdb171'} opacity={r.powerLost > 2 ? 0.25 : 0.95} />))}
        <Box x={2.3} y={6.2} w={0.6} d={1} h={0.6} c={r.powerLost > 2 ? ['#c77d3a', '#9c5f29', '#78491e'] : ['#7d8f58', '#5d6c40', '#475331']} /><Cyl x={2.45} y={6.4} z={0.6} r={0.07} h={0.5} />
      </Z>
      {/* Effluent treatment */}
      <path d={line([7.3, 4, 0.1], [7.3, 5.6, 0.1])} stroke="#20303a" strokeWidth="11" fill="none" /><path d={line([7.3, 4, 0.1], [7.3, 5.6, 0.1])} stroke={water} strokeWidth="5" className="edge-live" fill="none" />
      <path d={line([10.7, 7.4, 0.1], [9.5, 7.4, 0.1])} stroke="#20303a" strokeWidth="9" fill="none" /><path d={line([10.7, 7.4, 0.1], [9.5, 7.4, 0.1])} stroke="#b98b3a" strokeWidth="3.4" className="edge-live" fill="none" opacity={r.scrapT > 0.8 ? 1 : 0.3} />
      <Z id="etp" {...zp}>
        <g onClick={pick('etp', 0)}><Cyl x={5.75} y={6.5} r={0.72} h={0.95} id="conc" top="#26343c" rim="#93a7b0">{(cx, cy, rx, ry) => { const k = r.tankPct / 100; return <g><clipPath id="tk"><ellipse cx={cx} cy={cy} rx={rx - 4} ry={ry - 3} /></clipPath><ellipse cx={cx} cy={cy + (1 - k) * 22} rx={rx - 4} ry={ry - 3} fill={water} clipPath="url(#tk)" /></g> }}</Cyl></g>
        <g onClick={pick('etp', 1)}><Cyl x={7.35} y={6.75} r={0.66} h={0.5} id="conc" top={water} rim="#93a7b0">{(cx, cy) => <g fill="#e3f6f0">{[[-18, 2], [-6, -8], [9, -3], [20, 4], [0, 9], [-11, 10]].map(([a, b], i) => <circle key={i} className="bub" style={{ animationDelay: `${i * 0.27}s` }} cx={cx + a} cy={cy + b} r={2.3} />)}</g>}</Cyl></g>
        <g onClick={pick('etp', 2)}><Cyl x={8.75} y={7.05} r={0.6} h={0.36} id="conc" top={r.cod > 250 ? '#a8495a' : '#57b3a4'} rim="#93a7b0">{(cx, cy, rx, ry) => <g transform={`translate(${cx},${cy}) scale(1,${ry / rx})`}><g className="paddle" style={{ animationDuration: '9s' }}><circle r={rx * 0.9} fill="none" /><rect x={-rx * 0.9} y="-1.8" width={rx * 1.8} height="3.6" fill="#dbe8ec" /></g><circle r="5" fill="#dbe8ec" /></g>}</Cyl></g>
        <Box x={8.3} y={5.75} w={0.95} d={0.5} h={0.6} c={STEEL} />
      </Z>
      {/* Quality lab */}
      <Z id="quality" {...zp}>
        <Box x={10.9} y={5.85} w={1.15} d={1.15} h={0.12} c={['#c9d8de', '#8fa2ab', '#71838c']} />
        {[0, 1].map((i) => <Box key={i} x={11 + i * 0.52} y={6.05} z={0.12} w={0.38} d={0.7} h={0.34} c={['#eef4f6', '#b7c7ce', '#96a8b0']} />)}
        <Box x={11.1} y={6.2} z={0.46} w={0.13} d={0.13} h={0.26} c={['#8ff0c8', '#34d399', '#1f9e6f']} /><Box x={11.65} y={6.45} z={0.46} w={0.13} d={0.13} h={0.2} c={['#ffc0cb', '#f4516c', '#c22c49']} />
        <g opacity=".34"><Box x={10.85} y={5.8} w={1.25} d={1.25} h={1.15} c={['#bfe6f5', '#8fd0ea', '#5fa3bf']} /></g>
        {Array.from({ length: Math.min(6, Math.round(s.hold / 4)) }, (_, i) => <Box key={i} x={10.85 + (i % 3) * 0.45} y={7.35 + Math.floor(i / 3) * 0.5} w={0.36} d={0.36} h={0.42} c={['#e08092', '#b8495e', '#8f3547']} />)}
      </Z>
      <Belt id="fg" r={r} running={running} crates={crates} />
      {/* Dispatch dock */}
      <g>
        <Slab x={14.2} y={5.5} w={2.6} d={3} stroke="#3a4f5b" />
        {Array.from({ length: Math.min(6, Math.round(s.fg / 18)) }, (_, i) => <Box key={i} x={14.45 + (i % 3) * 0.55} y={5.75 + Math.floor(i / 3) * 0.55} w={0.44} d={0.42} h={0.52} c={CARD} />)}
        <Box x={15.05} y={7.1} z={0.18} w={1.2} d={0.9} h={1} c={['#d5e0e5', '#a9b9c1', '#84959e']} /><Box x={16.28} y={7.14} z={0.14} w={0.42} d={0.8} h={0.7} c={['#e58a3c', '#b96a28', '#93531e']} />
        <Face x={16.7} y={7.25} z={0.46} w={0.58} h={0.28} side="right" fill="#12222b" />
        {[15.3, 16, 16.5].map((x) => <circle key={x} cx={pt(x, 8.02, 0.13)[0]} cy={pt(x, 8.02, 0.13)[1]} r="6.5" fill="#0a0f12" stroke="#5d717d" strokeWidth="1.6" />)}
        <text x={pt(15.5, 8.75)[0] - 105} y={pt(15.5, 8.75)[1] + 14} fontSize="14.5" fill="#a3b4be" textAnchor="middle">{`Dispatch: ${Math.round(r.shipped)} t, OTIF ${Math.round(r.otif)}%`}</text>
      </g>

      {[['procurement', -2.4, 1.2, 1.75], ['stores', 1.6, 0.6, 2.7], ['processing', 8.4, 0.1, 1.55], ['packaging', 14.3, 0.1, 1.15], ['admin', 1.2, 6.8, 2.6], ['etp', 8.85, 5.7, 1.05], ['quality', 11.7, 6.5, 1.75]].map(([id, x, y, z]) => (
        <Label key={id} name={DEPT[id].short} value={val[id]} st={st(id)} x={x} y={y} z={z} count={alarms(id)} onPick={() => onPick(id)} />
      ))}
    </svg>
  )
}
