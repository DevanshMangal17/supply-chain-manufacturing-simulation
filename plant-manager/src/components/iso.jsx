// Small isometric drawing kit. World units are floor cells, z is height.
export const U = 44
const OX = 388, OY = 152
export const pt = (x, y, z = 0) => [OX + (x - y) * U * 0.866, OY + (x + y) * U * 0.5 - z * U * 0.92]
const poly = (...ps) => ps.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')
export const Slab = ({ x, y, w, d, stroke, fill = '#1c2932' }) => (
  <g>
    <polygon points={poly(pt(x, y + d), pt(x + w, y + d), pt(x + w, y + d, -0.16), pt(x, y + d, -0.16))} fill="#0d161b" />
    <polygon points={poly(pt(x + w, y), pt(x + w, y + d), pt(x + w, y + d, -0.16), pt(x + w, y, -0.16))} fill="#111c23" />
    <polygon className="slab" points={poly(pt(x, y), pt(x + w, y), pt(x + w, y + d), pt(x, y + d))} fill={fill} stroke={stroke} strokeWidth="1.8" />
  </g>
)
export const Box = ({ x, y, z = 0, w, d, h, c = ['#4a606e', '#344752', '#273740'], ...rest }) => (
  <g {...rest}>
    <polygon points={poly(pt(x, y + d, z + h), pt(x + w, y + d, z + h), pt(x + w, y + d, z), pt(x, y + d, z))} fill={c[1]} />
    <polygon points={poly(pt(x + w, y, z + h), pt(x + w, y + d, z + h), pt(x + w, y + d, z), pt(x + w, y, z))} fill={c[2]} />
    <polygon points={poly(pt(x, y, z + h), pt(x + w, y, z + h), pt(x + w, y + d, z + h), pt(x, y + d, z + h))} fill={c[0]} />
  </g>
)
export const Face = ({ x, y, z, w, h, side = 'left', fill, ...rest }) => (
  <polygon {...rest} fill={fill} points={side === 'left' ? poly(pt(x, y, z + h), pt(x + w, y, z + h), pt(x + w, y, z), pt(x, y, z)) : poly(pt(x, y, z + h), pt(x, y + w, z + h), pt(x, y + w, z), pt(x, y, z))} />
)
export const Cyl = ({ x, y, z = 0, r, h, top = '#5d7685', id = 'steel', rim = '#8ba3b1', children }) => {
  const [cx, cy] = pt(x, y, z), [, ty] = pt(x, y, z + h), rx = r * U * 1.2247, ry = r * U * 0.7071
  return (
    <g>
      <path d={`M${cx - rx},${ty} L${cx - rx},${cy} A${rx},${ry} 0 0 0 ${cx + rx},${cy} L${cx + rx},${ty} Z`} fill={`url(#${id})`} />
      <ellipse cx={cx} cy={ty} rx={rx} ry={ry} fill={top} stroke={rim} strokeWidth="1.2" />
      {children?.(cx, ty, rx, ry)}
    </g>
  )
}
export const line = (...p) => p.map((q, i) => `${i ? 'L' : 'M'}${pt(...q).map((n) => n.toFixed(1)).join(',')}`).join(' ')
