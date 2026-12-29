// Common random numbers: every draw is keyed by (seed, day, stream).
// Order of calls never matters, so a counterfactual replay sees the same weather.
export function hash(...parts) {
  const str = parts.join('|')
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  h = Math.imul(h, 3266489909)
  h ^= h >>> 16
  return h >>> 0
}
export const rand = (...parts) => hash(...parts) / 4294967296
export const normal = (...parts) => {
  const u = Math.max(1e-9, rand(...parts, 'u'))
  const v = rand(...parts, 'v')
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
export const shuffle = (arr, ...parts) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(...parts, i) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
