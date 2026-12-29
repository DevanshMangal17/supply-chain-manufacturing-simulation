// Compact card format. fx: immediate deltas. m: timed parameter changes [key, value, days].
// t: trust by department. later: delayed consequences, each with a day offset and optional probability.
export const C = (id, title, brief, concept, ...opts) => ({ id, title, brief, concept, opts })
export const O = (label, note, fx = {}, extra = {}) => ({ label, note, fx, ...extra })
