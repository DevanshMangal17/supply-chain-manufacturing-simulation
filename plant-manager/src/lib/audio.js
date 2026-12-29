// Optional UI cues, synthesised on demand. Silent until the player turns sound on.
let ctx
const tone = (f, t, d, type = 'sine', g = 0.05) => {
  const o = ctx.createOscillator(), a = ctx.createGain(), now = ctx.currentTime + t
  o.type = type; o.frequency.setValueAtTime(f, now)
  a.gain.setValueAtTime(0, now); a.gain.linearRampToValueAtTime(g, now + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, now + d)
  o.connect(a).connect(ctx.destination); o.start(now); o.stop(now + d + 0.02)
}
const CUES = {
  tick: () => tone(620, 0, 0.05, 'triangle', 0.03),
  commit: () => { tone(330, 0, 0.09, 'triangle'); tone(495, 0.06, 0.12, 'triangle') },
  shift: () => { tone(98, 0, 1.4, 'sawtooth', 0.012); tone(147, 0.1, 1.2, 'sine', 0.03) },
  ok: () => { tone(523, 0, 0.12); tone(659, 0.09, 0.12); tone(784, 0.18, 0.25) },
  bad: () => { tone(196, 0, 0.18, 'square', 0.025); tone(147, 0.16, 0.32, 'square', 0.025) },
}
export function cue(name, muted) {
  if (muted) return
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.(); CUES[name]?.() } catch { /* sound is optional */ }
}
