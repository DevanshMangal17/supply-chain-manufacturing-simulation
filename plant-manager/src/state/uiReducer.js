// View state only. Nothing here can change a simulation result.
export const initialUi = { running: false, zone: null, machine: null, drawer: null, term: null, hover: null, picked: {}, muted: true, stamps: [], stampId: 0 }
export function uiReducer(u, a) {
  switch (a.type) {
    case 'zone': return { ...u, zone: a.zone, machine: a.machine ?? null }
    case 'drawer': return { ...u, drawer: u.drawer === a.tab && !a.term ? null : a.tab, term: a.term ?? null }
    case 'hover': return { ...u, hover: a.preview }
    case 'pick': return { ...u, picked: { ...u.picked, [a.card]: a.i } }
    case 'phase': return { ...u, hover: null, picked: {} }
    case 'running': return { ...u, running: a.on, zone: a.on ? null : u.zone }
    case 'mute': return { ...u, muted: !u.muted }
    case 'stamp': return { ...u, stamps: a.stamps.map((s, i) => ({ ...s, id: u.stampId + i })), stampId: u.stampId + a.stamps.length }
    case 'unstamp': return { ...u, stamps: u.stamps.filter((s) => s.id !== a.id) }
    case 'reset': return { ...initialUi, muted: u.muted, stampId: u.stampId }
    default: return u
  }
}
