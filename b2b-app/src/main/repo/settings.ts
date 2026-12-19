import { EMPTY_SHOWCASE, SUPPORT_PHONE, type Settings } from '@shared/types'
import { configurePermRestrictions } from '@shared/perms'
import { DEFAULT_BRAND_ALIASES } from '@shared/identity'
import { cloud, must, mustVoid } from '../cloud/client'
import { getDb } from '../db'

export const DEFAULT_SETTINGS: Settings = {
  company_name: 'Yamansa Rulman',
  company_phone: SUPPORT_PHONE,
  company_email: '',
  company_address: '',
  company_web: 'yamansarulman.com',
  default_currency: 'EUR',
  rate_usd: 35.5,
  rate_eur: 38.5,
  vat_pct: 20,
  low_stock_threshold: 5,
  show_prices_to_dealers: true,
  show_auto_prices: true,
  price_preference: 'manual',
  auto_disable_on_manual: true,
  restrict_shelf: false,
  restrict_description: false,
  card_price_pct: 5,
  theme: 'system',
  font_scale: 1,
  reduce_motion: false,
  density: 'comfortable',
  background_notifications: true,
  brand_aliases: DEFAULT_BRAND_ALIASES,
  showcase: EMPTY_SHOWCASE
}

/** Per-device preferences; everything else is shared company-wide through the cloud `settings` table. */
const LOCAL_KEYS: ReadonlySet<keyof Settings> = new Set<keyof Settings>([
  'default_currency',
  'theme',
  'font_scale',
  'reduce_motion',
  'density',
  'background_notifications'
])
const MIN_VERSION_KEYS = new Set(['min_version_android', 'min_version_ios', 'min_version_windows'])

export function isLocalSetting(key: string): boolean {
  return LOCAL_KEYS.has(key as keyof Settings)
}

/** Reads the local table, which doubles as the cache of the shared settings (see `pullSettings`). */
export function getSettings(): Settings {
  const rows = getDb().prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS }
  for (const r of rows) {
    if (r.key in DEFAULT_SETTINGS || MIN_VERSION_KEYS.has(r.key)) {
      try {
        out[r.key] = JSON.parse(r.value)
      } catch {
        out[r.key] = r.value
      }
    }
  }
  const settings = out as unknown as Settings
  configurePermRestrictions(settings)
  return settings
}

function writeLocal(patch: Record<string, unknown>): void {
  const db = getDb()
  const up = db.prepare('INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
  db.transaction(() => {
    for (const [k, v] of Object.entries(patch)) if (k in DEFAULT_SETTINGS || MIN_VERSION_KEYS.has(k)) up.run(k, JSON.stringify(v))
  })()
}

export async function setSettings(patch: Partial<Settings>): Promise<Settings> {
  const shared: { key: string; value: unknown }[] = []
  for (const [k, v] of Object.entries(patch)) {
    if (k in DEFAULT_SETTINGS && !isLocalSetting(k)) shared.push({ key: k, value: v })
  }
  if (shared.length) mustVoid(await cloud().from('settings').upsert(shared))
  writeLocal(Object.fromEntries(Object.entries(patch).filter(([k]) => k in DEFAULT_SETTINGS)))
  return getSettings()
}

export function setLocalSettings(patch: Partial<Settings>): Settings {
  const local: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(patch)) if (isLocalSetting(k)) local[k] = v
  writeLocal(local)
  return getSettings()
}

export function setLiveExchangeRates(rate_eur: number, rate_usd: number): Settings {
  writeLocal({ rate_eur, rate_usd, default_currency: 'EUR' })
  return getSettings()
}

export async function pullSettings(): Promise<void> {
  const rows = must(await cloud().from('settings').select('*'))
  const patch: Record<string, unknown> = {}
  for (const r of rows) {
    if ((r.key === 'rate_eur' || r.key === 'rate_usd') && Number(r.value) <= 0) continue
    if ((r.key in DEFAULT_SETTINGS && !isLocalSetting(r.key)) || MIN_VERSION_KEYS.has(r.key)) patch[r.key] = r.value
  }
  const remoteKeys = new Set(rows.map((row) => row.key))
  const remove = getDb().prepare('DELETE FROM settings WHERE key = ?')
  for (const key of MIN_VERSION_KEYS) if (!remoteKeys.has(key)) remove.run(key)
  writeLocal(patch)
}
