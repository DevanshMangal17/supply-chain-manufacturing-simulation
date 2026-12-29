import { useMemo, useState } from 'react'
// Cash bridge from opening to closing balance. Small lines are grouped so every bar is readable.
export default function Waterfall({ r }) {
  const [hi, setHi] = useState(null)
  const bars = useMemo(() => {
    const G = { 'Payroll and overhead': 'Running cost', Conversion: 'Running cost', Overtime: 'Running cost', 'Changeover cleaning': 'Running cost', 'Effluent treatment': 'Running cost', Rework: 'Quality and penalties', 'Credit notes': 'Quality and penalties', 'Late penalties': 'Quality and penalties', 'Pollution board fine': 'Quality and penalties', 'Supplier payments': 'Suppliers', 'Advance payments': 'Suppliers', 'Customer receipts': 'Receipts' }
    const m = {}
    for (const f of r.flow.slice(1)) { const k = f.decision ? 'Your decisions' : G[f.label] || f.label; (m[k] ||= { k, v: 0, parts: [] }).v += f.amt; if (Math.abs(f.amt) > 0.05) m[k].parts.push(f) }
    let at = r.opening
    const seq = ['Receipts', 'Suppliers', 'Running cost', 'Quality and penalties', 'Your decisions'].filter((k) => m[k]).map((k) => { const a = at; at += m[k].v; return { ...m[k], a, b: at } })
    return [{ k: 'Opening', a: 0, b: r.opening, total: true, v: r.opening, parts: [] }, ...seq, { k: 'Closing', a: 0, b: r.closing, total: true, v: r.closing, parts: [] }]
  }, [r])
  const W = 480, H = 176, top = 22, bot = 40
  const max = Math.max(...bars.map((b) => Math.max(b.a, b.b)), 1), min = Math.min(0, ...bars.map((b) => Math.min(b.a, b.b)))
  const y = (v) => top + ((max - v) / (max - min)) * (H - top - bot), bw = W / bars.length
  const h = bars[hi]
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`Cash moved from ${r.opening.toFixed(0)} to ${r.closing.toFixed(0)} lakh rupees`}>
        <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="#2a3b47" />
        {bars.map((b, i) => {
          const y1 = y(Math.max(b.a, b.b)), hh = Math.max(2, Math.abs(y(b.a) - y(b.b))), c = b.total ? '#8fd0ea' : b.v >= 0 ? '#34d399' : '#f4516c'
          const words = b.k.split(' '), l1 = words.length > 2 ? words.slice(0, 2).join(' ') : words[0], l2 = words.length > 2 ? words.slice(2).join(' ') : words[1]
          return (
            <g key={b.k} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className="rise" style={{ animationDelay: `${i * 70}ms` }}>
              <rect x={i * bw} width={bw} height={H} fill="transparent" />
              <rect x={i * bw + 9} width={bw - 18} y={y1} height={hh} rx="3" fill={c} opacity={hi === null || hi === i ? 1 : 0.4} />
              {i < bars.length - 1 && <line x1={i * bw + bw - 9} x2={(i + 1) * bw + 9} y1={y(b.b)} y2={y(b.b)} stroke="#5d7380" strokeDasharray="2 3" />}
              <text x={i * bw + bw / 2} y={y1 - 5} textAnchor="middle" className="num" fontSize="15" fill="#e9f0f3">{b.total ? '' : b.v >= 0 ? '+' : '-'}{Math.abs(b.v).toFixed(Math.abs(b.v) < 10 ? 1 : 0)}</text>
              <text x={i * bw + bw / 2} y={H - 23} textAnchor="middle" fontSize="12.5" fill="#a3b4be">{l1}</text><text x={i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="12.5" fill="#a3b4be">{l2}</text>
            </g>
          )
        })}
      </svg>
      <figcaption className="min-h-10 text-[13.5px] text-dim">{h?.parts.length ? h.parts.map((p) => `${p.label} ${p.amt >= 0 ? '+' : '-'}${Math.abs(p.amt).toFixed(1)}`).join(', ') : `₹ lakh. EBIT for the day was ${r.ebit >= 0 ? '' : '-'}₹${Math.abs(r.ebit).toFixed(1)} L. Receipts lag sales by 10 days.`}</figcaption>
    </figure>
  )
}
