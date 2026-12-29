import stores from './cards-stores.js'
import procurement from './cards-procurement.js'
import processing from './cards-processing.js'
import packaging from './cards-packaging.js'
import quality from './cards-quality.js'
import etp from './cards-etp.js'
import admin from './cards-admin.js'
import { SHARED } from './shared.js'
import { SHOCKS } from './shocks.js'
export const ROLE_CARDS = { stores, procurement, processing, packaging, quality, etp, admin }
export { SHARED, SHOCKS }
export const CARD = Object.fromEntries([...Object.values(ROLE_CARDS).flat(), ...SHARED, ...SHOCKS].map((c) => [c.id, c]))
