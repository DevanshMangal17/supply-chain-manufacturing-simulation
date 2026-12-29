import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Boxes, ClipboardCheck, Droplets, FlaskConical, Minus, Package, Receipt, ShoppingCart, Users } from 'lucide-react'
export const ICON = { stores: Receipt, procurement: ShoppingCart, processing: FlaskConical, packaging: Package, quality: ClipboardCheck, etp: Droplets, admin: Users, all: Boxes }
export const TXT = { ok: 'text-ok', warn: 'text-warn', crit: 'text-crit' }
export const HEX = { ok: '#34d399', warn: '#f5a524', crit: '#f4516c' }
export const signed = (v, d = 0) => `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(d)}`

// Numbers glide to their new value.
export function useGlide(v, ms = 600) {
  const [x, set] = useState(v), from = useRef(v)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { set(v); from.current = v; return }
    const a = from.current, t0 = performance.now(); let id
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; const y = a + (v - a) * e; from.current = y; set(y); if (k < 1) id = requestAnimationFrame(step) }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [v, ms])
  return x
}
export function Delta({ v, up, digits = 0 }) {
  const flat = Math.abs(v) < 0.5 * 10 ** -digits
  const good = up ? v > 0 : v < 0
  const I = flat ? Minus : v > 0 ? ArrowUp : ArrowDown
  return <span key={v} className={`num rise inline-flex items-center gap-0.5 rounded-full px-1.5 text-[13px] leading-5 ${flat ? 'bg-raise text-dim' : good ? 'bg-ok/15 text-ok' : 'bg-crit/15 text-crit'}`}><I size={12} strokeWidth={3} aria-hidden />{flat ? 'flat' : Math.abs(v).toFixed(digits)}</span>
}
export function Spark({ data, st = 'ok', w = 84, h = 26 }) {
  if (data.length < 2) return <svg width={w} height={h} aria-hidden><line x1="0" x2={w} y1={h - 3} y2={h - 3} stroke="#2a3b47" /></svg>
  const lo = Math.min(...data), hi = Math.max(...data), sp = hi - lo || 1
  const P = data.map((v, i) => [2 + (i / (data.length - 1)) * (w - 8), h - 4 - ((v - lo) / sp) * (h - 8)])
  return <svg width={w} height={h} aria-hidden><polyline points={P.map((p) => p.join()).join(' ')} fill="none" stroke="#6d8796" strokeWidth="2" strokeLinejoin="round" /><circle cx={P.at(-1)[0]} cy={P.at(-1)[1]} r="3.5" fill={HEX[st]} stroke="#17222a" strokeWidth="1.5" /></svg>
}
export function Gauge({ pct, target, st, value, label, delta, size = 118 }) {
  const g = useGlide(pct), R = 46, L = Math.PI * R * 1.5
  const a = (p) => ((135 + 270 * p) * Math.PI) / 180
  return (
    <figure className="flex min-w-0 flex-col items-center">
      <svg viewBox="0 0 120 104" width={size} role="img" aria-label={`${label} ${value}`}>
        <g fill="none" strokeWidth="9" strokeLinecap="round" transform="rotate(135 60 60)">
          <circle cx="60" cy="60" r={R} stroke="#233340" strokeDasharray={`${L} 400`} />
          <circle cx="60" cy="60" r={R} stroke={HEX[st]} strokeDasharray={`${Math.max(0.01, (g / 100) * L)} 400`} style={{ transition: 'stroke .4s' }} />
        </g>
        {target !== undefined && <line x1={60 + 38 * Math.cos(a(target / 100))} y1={60 + 38 * Math.sin(a(target / 100))} x2={60 + 53 * Math.cos(a(target / 100))} y2={60 + 53 * Math.sin(a(target / 100))} stroke="#e9f0f3" strokeWidth="2.5" />}
        <text x="60" y="66" textAnchor="middle" className="num" fontSize="27" fill="#e9f0f3">{value}</text>
        {delta}
      </svg>
      <figcaption className="-mt-1.5 text-center text-[13.5px] font-medium text-dim">{label}</figcaption>
    </figure>
  )
}
export const Btn = ({ kind = 'main', className = '', ...p }) => <button className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-semibold transition-colors ${kind === 'main' ? 'bg-ice text-floor hover:bg-white disabled:bg-raise disabled:text-faint' : 'border border-line bg-raise/60 text-ink hover:border-ice/60 hover:bg-raise disabled:text-faint'} ${className}`} {...p} />
