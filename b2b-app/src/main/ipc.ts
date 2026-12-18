import type { ApiArgs, ApiChannel, ApiResult, AppEvent } from '@shared/api'
import { brandOrigin } from '@shared/identity'
import { hasPerm } from '@shared/perms'
import type {
  ActivityEvent,
  ActivityKind,
  ActivityListQuery,
  ActivityPerson,
  ActivityPersonInfo,
  ActivityPlatform,
  ActivityProfile,
  ActivityRange,
  ActivityRow,
  Order,
  Perm,
  ProfileEvent,
  ProfileProduct,
  ProfileSession,
  Session,
  SiteActivityRow,
  StockLogQuery,
  StockLogRow,
  TrafficLostProductRow,
  TrafficJourneyQuery,
  TrafficPageRow,
  TrafficRecentQuery,
  TrafficReferrerRow,
  TrafficVisitorPage,
  TrafficVisitorQuery,
  TrafficSite,
  TrafficSource,
  TrafficSummary,
  TrafficSummaryQuery,
  UserRole,
  Product
} from '@shared/types'
import { app, BrowserWindow, clipboard, dialog, ipcMain, nativeTheme, net, shell } from 'electron'
import { dirname, join } from 'node:path'
import { discardFailedOps, flush, outboxCounts, setOutboxUser } from './cloud/outbox'
import { cloud, getStoredValue, isTransientCloudError, SESSION_CACHE_STORAGE_KEY, setStoredValue } from './cloud/client'
import type { ActivityLogRow } from './cloud/database.types'
import { toUser, toCustomer } from './cloud/map'
import { flushActivity, logActivity, setActivitySession } from './activity'
import { onSettingsSync, onSyncEvent, pullProducts, setStoragePolicy, startRealtime, stopRealtime, syncStatus } from './cloud/sync'
import { dbPath, deleteLocalDatabase, normalize, wipeProducts } from './db'
import { setBackgroundMode, startAdminNotifications, stopAdminNotifications } from './notify'
import { deleteCustomer, getCustomer, listCustomers, saveCustomer, updateMyCompany } from './repo/customers'
import { dashboardStats } from './repo/dashboard'
import { orderHtml, orderToXlsx, productsToXlsx, templateXlsx } from './repo/exporter'
import { importLogs, previewFile, runImport } from './repo/importer'
import { createOrder, getOrder, listOrders, setOrderStatus } from './repo/orders'
import {
  allProductsForExport,
  bulkUpdateProducts,
  deleteProduct,
  deleteProducts,
  duplicateGroups,
  getProduct,
  mergeProducts,
  productFacets,
  productVariants,
  productsBySkus,
  purgeAllProducts,
  quickEntry,
  saveProduct,
  setPriceSource,
  searchProducts,
  similarProducts
} from './repo/products'
import { seedDemo } from './repo/seed'
import { getSettings, isLocalSetting, pullSettings, setLiveExchangeRates, setLocalSettings, setSettings } from './repo/settings'
import { approveUser, attachUser, changePassword, createDealerAccount, currentSession, deleteUser, isTransientRestoreError, listUsers, login, logout, registerUser, rememberedSession, revealPassword, saveUser, trySilentReauth } from './repo/users'
import { installUpdateNow, requestUpdateCheck, updateState } from './updater'
import { uploadMedia } from './media'

let session: Session | null = null
let sessionExpiredNotice: string | null = null
const SESSION_EXPIRED_MESSAGE = 'Oturumunuz kapandı, lütfen yeniden giriş yapın.'
let sessionCheckTimer: ReturnType<typeof setInterval> | null = null
let sessionCheckInFlight = false
let exchangeRateTimer: ReturnType<typeof setInterval> | null = null

export async function refreshLiveExchangeRates(): Promise<void> {
  const endpoints = [
    'https://open.er-api.com/v6/latest/EUR',
    'https://api.frankfurter.app/latest?from=EUR&to=TRY,USD'
  ]
  for (const url of endpoints) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!res.ok) continue
      const data = (await res.json()) as { rates?: { TRY?: unknown; USD?: unknown } }
      const eurToTry = Number(data?.rates?.TRY)
      const eurToUsd = Number(data?.rates?.USD)
      if (Number.isFinite(eurToTry) && eurToTry > 1 && Number.isFinite(eurToUsd) && eurToUsd > 0.1) {
        const rate_eur = Math.round(eurToTry * 10000) / 10000
        const rate_usd = Math.round((eurToTry / eurToUsd) * 10000) / 10000
        setLiveExchangeRates(rate_eur, rate_usd)
        broadcast('settings:changed')
        return
      }
    } catch {
      // try next provider
    }
  }
}

const EXTERNAL_HOSTS = new Set(['wa.me', 'api.whatsapp.com', 'github.com', 'www.microsoft.com'])

/** Only phone/mail links and a handful of https hosts may leave the app; everything else is rejected before reaching the OS. */
export function isAllowedExternal(raw: string): boolean {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  if (url.protocol === 'tel:' || url.protocol === 'mailto:') return true
  return url.protocol === 'https:' && EXTERNAL_HOSTS.has(url.hostname)
}

type Handler<C extends ApiChannel> = (args: ApiArgs<C>, event: Electron.IpcMainInvokeEvent) => ApiResult<C> | Promise<ApiResult<C>>

function handle<C extends ApiChannel>(channel: C, fn: Handler<C>): void {
  ipcMain.handle(channel, (event, args) => fn(args as ApiArgs<C>, event))
}

function requireRole(...roles: Session['user']['role'][]): Session {
  if (!session) throw new Error('Oturum açılmamış.')
  if (roles.length && !roles.includes(session.user.role)) throw new Error('Bu işlem için yetkiniz yok.')
  return session
}

function requireAdmin(): Session {
  if (!session) throw new Error('Oturum açılmamış.')
  if (session.user.role !== 'admin') throw new Error('Bu işlem için yetkiniz yok.')
  return session
}

function pageBounds(offset: number, limit: number): { offset: number; limit: number } {
  return {
    offset: Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0,
    limit: Number.isFinite(limit) ? Math.max(1, Math.min(200, Math.floor(limit))) : 50
  }
}

function dateBoundary(value: string, end = false): string {
  const date = new Date(`${value}T${end ? '23:59:59.999' : '00:00:00'}`)
  if (Number.isNaN(date.getTime())) throw new Error('Tarih filtresi geçersiz.')
  return date.toISOString()
}

function activityDateBoundary(value: string, end = false): { value: string; exclusive: boolean } {
  if (value.includes('T')) {
    const instant = new Date(value)
    if (Number.isNaN(instant.getTime())) throw new Error('Tarih filtresi geçersiz.')
    return { value: instant.toISOString(), exclusive: true }
  }
  return { value: dateBoundary(value, end), exclusive: false }
}

const trafficSources = new Set<TrafficSource>(['all', 'app', 'yamansarulman', 'rulmansitesi', 'teknikkesici'])
const trafficSites = new Set<TrafficSite>(['yamansarulman', 'rulmansitesi', 'teknikkesici'])

type ResolvedPerson = ActivityPersonInfo & { role: UserRole }

function validateActivityRange(range: ActivityRange): { from: string; to: string } {
  const from = new Date(range?.from ?? '')
  const to = new Date(range?.to ?? '')
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from >= to || to.getTime() - from.getTime() > 92 * 86_400_000) {
    throw new Error('Hareket tarih aralığı geçersiz.')
  }
  return { from: from.toISOString(), to: to.toISOString() }
}

function validateTrafficRange(query: TrafficSummaryQuery): { from: string; to: string } {
  if (!query || !trafficSources.has(query.source)) throw new Error('Geçersiz trafik kaynağı.')
  const { from, to } = validateActivityRange(query)
  if (query.source === 'app') throw new Error('Web trafik kaynağı seçilmelidir.')
  return { from, to }
}

function activityQueryKey(value: string): string {
  return value.toLocaleLowerCase('tr-TR').replace(/[\s.\-/_]+/g, '')
}

function profileProduct(product: Product | null | undefined): ProfileProduct | null {
  if (!product) return null
  return { id: product.id, sku: product.sku, brand: product.brand, name: product.name, stock: product.stock }
}

function resolveActivityProducts(rows: Array<{ product_id?: number | null; sku?: string | null; brand?: string | null }>): Array<ProfileProduct | null> {
  const byId = new Map<number, ProfileProduct | null>()
  for (const id of new Set(rows.map((row) => row.product_id).filter((value): value is number => value !== null && value !== undefined))) {
    byId.set(id, profileProduct(getProduct(id)))
  }
  const unresolved = rows.filter((row) => row.product_id === null || row.product_id === undefined)
  const candidates = productsBySkus([...new Set(unresolved.map((row) => row.sku?.trim() ?? '').filter(Boolean))])
  const bySku = new Map<string, Product[]>()
  for (const product of candidates) {
    const key = normalize(product.sku)
    const list = bySku.get(key) ?? []
    list.push(product)
    bySku.set(key, list)
  }
  return rows.map((row) => {
    const identified = row.product_id == null ? null : byId.get(row.product_id) ?? null
    if (identified) return identified
    if (row.product_id != null) return null
    const options = bySku.get(normalize(row.sku ?? '')) ?? []
    const brand = normalize(brandOrigin(row.brand ?? '').base)
    const matches = options.filter((product) => normalize(brandOrigin(product.brand).base) === brand)
    return matches.length === 1 ? profileProduct(matches[0]) : null
  })
}

function activitySearchResults(query: string, cache: Map<string, number | null>): number | null {
  const trimmed = query.trim()
  if (!trimmed) return null
  const key = activityQueryKey(trimmed)
  if (!cache.has(key)) cache.set(key, searchProducts({ q: trimmed, limit: 1 }).total)
  return cache.get(key) ?? null
}

async function attachTrafficLabels(rows: SiteActivityRow[]): Promise<SiteActivityRow[]> {
  const visitors = [...new Set(rows.map((row) => row.visitor))]
  if (!visitors.length) return rows
  const result = await cloud().from('visitor_labels').select('site,visitor,label,note').in('visitor', visitors)
  if (result.error) throw result.error
  const labels = new Map(result.data.map((row) => [`${row.site}:${row.visitor}`, row]))
  return rows.map((row) => {
    const label = labels.get(`${row.site}:${row.visitor}`)
    return { ...row, label: label?.label ?? '', label_note: label?.note ?? '' }
  })
}

async function resolvePeople(ids: Array<string | null>): Promise<Map<string, ResolvedPerson>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))]
  const people = new Map<string, ResolvedPerson>()
  if (!unique.length) return people
  const profiles = await cloud().from('profiles').select('id,username,display_name,role,customer_id').in('id', unique)
  if (profiles.error) throw profiles.error
  const customerIds = [...new Set(profiles.data.map((profile) => profile.customer_id).filter((id): id is number => id !== null))]
  const customers = customerIds.length
    ? await cloud().from('customers').select('id,name').in('id', customerIds)
    : { data: [], error: null }
  if (customers.error) throw customers.error
  const companies = new Map(customers.data.map((customer) => [customer.id, customer.name]))
  for (const profile of profiles.data) {
    people.set(profile.id, {
      display_name: profile.display_name || profile.username,
      username: profile.username,
      company: profile.customer_id === null ? '' : companies.get(profile.customer_id) ?? '',
      role: profile.role
    })
  }
  return people
}

export function broadcast(channel: AppEvent, payload?: unknown): void {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(channel, payload)
}

async function saveDialog(win: BrowserWindow | null, defaultName: string, ext: string, label: string): Promise<string | null> {
  const r = await dialog.showSaveDialog(win ?? BrowserWindow.getAllWindows()[0], {
    defaultPath: join(app.getPath('documents'), defaultName),
    filters: [{ name: label, extensions: [ext] }]
  })
  return r.canceled || !r.filePath ? null : r.filePath
}

function requirePerm(perm: Perm): Session {
  const s = requireRole()
  if (!hasPerm(s.user, perm)) throw new Error('Bu işlem için yetkiniz yok.')
  return s
}

/** Shelf location is internal warehouse data; only accounts with the shelf ability see it. Prices are also stripped when hidden. */
function sanitizeProducts<T extends { shelf: string; locations: import('@shared/types').ProductLocation[]; price?: number | null; auto_price?: number | null; list_price?: number | null; card_price?: number | null; description?: string }>(items: T[]): T[] {
  const s = requireRole()
  const settings = getSettings()
  const canSeeShelf = hasPerm(s.user, 'shelf')
  const canSeePrices = settings.show_prices_to_dealers || hasPerm(s.user, 'prices')
  const canSeeDescription = !settings.restrict_description || hasPerm(s.user, 'description')
  if (canSeeShelf && canSeePrices && canSeeDescription) return items
  return items.map((p) => ({
    ...p,
    ...(canSeeShelf ? {} : { shelf: '', locations: [] }),
    ...(canSeePrices ? {} : { price: null, auto_price: null, list_price: null, card_price: null }),
    ...(canSeeDescription || p.description === undefined ? {} : { description: '' })
  }))
}

export function currentRole(): Session['user']['role'] | null {
  return session?.user.role ?? null
}

async function refreshSessionProfile(userId: string): Promise<void> {
  const current = session
  if (!current || current.user.id !== userId) return
  const result = await cloud().from('profiles').select('*').eq('id', userId).maybeSingle()
  if (session !== current) return
  if (result.error) {
    if (!net.isOnline() || isTransientCloudError(result.error, result.status)) return
    console.warn('Kullanıcı profili eşitlenemedi.', result.error)
    return
  }
  if (!result.data || !result.data.active || !result.data.approved) {
    expireSession()
    return
  }
  const user = toUser(result.data)
  const previous = current.user
  const changed = previous.username !== user.username ||
    previous.display_name !== user.display_name ||
    previous.role !== user.role ||
    previous.customer_id !== user.customer_id ||
    previous.active !== user.active ||
    previous.approved !== user.approved ||
    JSON.stringify(previous.perms) !== JSON.stringify(user.perms)
  if (!changed) return
  let customer = current.customer
  if (previous.customer_id !== user.customer_id) {
    const card = user.customer_id == null ? null : await cloud().from('customers').select('*').eq('id', user.customer_id).maybeSingle()
    if (card?.error) return
    customer = card?.data ? toCustomer(card.data) : null
    if (session !== current) return
  }
  const updated = { ...current, user, customer }
  session = updated
  setStoredValue(SESSION_CACHE_STORAGE_KEY, JSON.stringify(updated))
  const policyChanged = setStoragePolicy(user, getSettings().show_prices_to_dealers)
  broadcast('session:changed')
  if (previous.role === 'admin' && user.role !== 'admin') stopAdminNotifications()
  else if (previous.role !== 'admin' && user.role === 'admin') {
    void startAdminNotifications(user.id, getSettings().background_notifications)
  }
  if (policyChanged) {
    void pullProducts(true)
      .then(() => broadcast('products:changed'))
      .catch(() => broadcast('products:changed'))
  }
}

/**
 * Runs after sign-in / session restore: shared settings + product mirror pull,
 * realtime listeners, tray notifications (admin).
 */
async function activate(s: Session, restored = false): Promise<void> {
  session = s
  setStoragePolicy(s.user, getSettings().show_prices_to_dealers)
  sessionExpiredNotice = null
  if (sessionCheckTimer) clearInterval(sessionCheckTimer)
  sessionCheckTimer = setInterval(() => {
    if (sessionCheckInFlight || !session) return
    sessionCheckInFlight = true
    const userId = session.user.id
    void cloud().auth.getSession().then(async ({ data, error }) => {
      if (session?.user.id !== userId) return
      if (error || !data.session || data.session.user.id !== userId) {
        if (!net.isOnline() || isTransientRestoreError(error)) return
        const reauthedId = await trySilentReauth().catch(() => null)
        if (reauthedId !== userId) {
          if (!rememberedSession(userId)) expireSession()
          return
        }
      }
      await refreshSessionProfile(userId)
    }).catch(() => undefined).finally(() => {
      sessionCheckInFlight = false
    })
  }, 30_000)
  sessionCheckTimer.unref?.()
  setOutboxUser(s.user.id)
  setActivitySession(s.user.id)
  logActivity({ kind: 'login', ...(restored ? { detail: { restored: true } } : {}) })
  try {
    await pullSettings()
    if (session?.user.id === s.user.id) {
      setStoragePolicy(session.user, getSettings().show_prices_to_dealers)
    }
  } catch (e) {
    console.error('settings pull failed', e)
  }
  void refreshLiveExchangeRates()
  broadcast('session:changed')
  // The product mirror can take a while on a fresh install; the UI opens right away and refreshes on products:changed.
  void (async () => {
    try {
      await pullProducts()
    } catch (e) {
      console.error('initial sync failed', e)
    }
    if (session !== s) return
    startRealtime()
    if (s.user.role === 'admin') await startAdminNotifications(s.user.id, getSettings().background_notifications)
    broadcast('products:changed')
    broadcast('sync:changed')
  })()
}

function deactivate(): void {
  if (sessionCheckTimer) clearInterval(sessionCheckTimer)
  sessionCheckTimer = null
  setActivitySession(null)
  session = null
  setOutboxUser(null)
  stopRealtime()
  stopAdminNotifications()
}

function expireSession(): void {
  if (!session) return
  deactivate()
  wipeProducts()
  broadcast('products:changed')
  sessionExpiredNotice = SESSION_EXPIRED_MESSAGE
  broadcast('session:changed')
}

/** Restores the remembered cloud session (refresh token on disk) before the window shows. */
let restoring: Promise<Session | null> | null = null

export function restoreSession(): Promise<Session | null> {
  if (session) return Promise.resolve(session)
  if (!restoring) {
    restoring = (async () => {
      const hadStoredSession = Boolean(getStoredValue(SESSION_CACHE_STORAGE_KEY))
      try {
        const s = await currentSession()
        if (s) await activate(s, true)
        else {
          if (hadStoredSession) sessionExpiredNotice = SESSION_EXPIRED_MESSAGE
          wipeProducts()
          broadcast('products:changed')
        }
        return s
      } catch (e) {
        console.error('session restore failed', e)
        if (!isTransientRestoreError(e)) {
          if (hadStoredSession) sessionExpiredNotice = SESSION_EXPIRED_MESSAGE
          wipeProducts()
          broadcast('products:changed')
        }
        return null
      } finally {
        restoring = null
      }
    })()
  }
  return restoring
}

export function registerIpc(onSetupError: (step: string, error: unknown) => void): void {
  const setup = (step: string, run: () => void): void => {
    try {
      run()
    } catch (error) {
      onSetupError(`registerIpc.${step}`, error)
    }
  }

  setup('refreshLiveExchangeRates', () => {
    void refreshLiveExchangeRates().catch((error) => console.warn('Döviz kuru alınamadı.', error))
  })
  setup('exchangeRateTimer', () => {
    if (exchangeRateTimer) clearInterval(exchangeRateTimer)
    exchangeRateTimer = setInterval(() => {
      void refreshLiveExchangeRates().catch((error) => console.warn('Döviz kuru alınamadı.', error))
    }, 30 * 60_000)
    exchangeRateTimer.unref?.()
  })

  setup('cloud().auth.onAuthStateChange', () => {
    cloud().auth.onAuthStateChange((event) => {
      if (event !== 'SIGNED_OUT') return
      setTimeout(() => {
        if (!session) return
        void trySilentReauth().then((reauthedId) => {
          if (!reauthedId && !rememberedSession(null)) expireSession()
        }).catch(() => undefined)
      }, 0)
    })
  })

  setup('onSettingsSync', () => onSettingsSync(() => {
    if (!session) return
    const changed = setStoragePolicy(session.user, getSettings().show_prices_to_dealers)
    if (changed) {
      pullProducts(true)
        .then(() => broadcast('products:changed'))
        .catch(() => broadcast('products:changed'))
    }
  }))

  setup('onSyncEvent', () => onSyncEvent((event, payload) => {
    if (event === 'status') broadcast('sync:changed', payload)
    else if (event === 'products') broadcast('products:changed')
    else if (event === 'orders') broadcast('orders:changed')
    else if (event === 'users') {
      broadcast('users:changed')
      const changedUserId = (payload as { id?: string } | undefined)?.id
      if (changedUserId && changedUserId === session?.user.id) {
        void refreshSessionProfile(changedUserId).catch((error) => console.warn('Kullanıcı profili eşitlenemedi.', error))
      }
    }
    else if (event === 'customers') broadcast('customers:changed')
    else if (event === 'settings') broadcast('settings:changed')
  }))

  handle('auth:login', async ({ username, password }) => {
    const s = await login(username, password)
    await activate(s)
    return s
  })
  handle('auth:logout', async () => {
    await flushActivity()
    await flush()
    const counts = outboxCounts()
    const unsent = counts.pending + counts.failed
    if (unsent > 0) throw new Error(`Gönderilmemiş veya hatalı ${unsent} kayıt var. Senkron kutusunu kontrol edip tekrar çıkış yapın.`)
    deactivate()
    await logout()
    deleteLocalDatabase()
    broadcast('products:changed')
  })
  handle('auth:register', async (input) => {
    await registerUser(input)
    broadcast('users:changed')
  })
  handle('activity:log', (event: ActivityEvent) => {
    requireRole()
    logActivity(event)
  })
  let lastPruneDay = ''
  handle('activity:open', async () => {
    requireAdmin()
    const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
    if (day === lastPruneDay) return
    lastPruneDay = day
    try {
      const { error } = await cloud().rpc('prune_logs')
      if (error) throw error
    } catch (error) {
      lastPruneDay = ''
      console.warn('Log cleanup failed.', error)
    }
  })
  handle('activity:list', async (filters: ActivityListQuery) => {
    requireAdmin()
    const { offset, limit } = pageBounds(filters.offset, filters.limit)
    let query = cloud().from('activity_log').select('*')
    if (filters.userId) query = query.eq('user_id', filters.userId)
    if (filters.kind) query = query.eq('kind', filters.kind)
    else if (filters.hideLogin) query = query.neq('kind', 'login')
    if (filters.platform) query = query.eq('platform', filters.platform)
    if (filters.from) query = query.gte('at', activityDateBoundary(filters.from).value)
    if (filters.to) {
      const boundary = activityDateBoundary(filters.to, true)
      query = boundary.exclusive ? query.lt('at', boundary.value) : query.lte('at', boundary.value)
    }
    const text = filters.text?.trim().replace(/[%_,()]/g, ' ').trim()
    if (text) query = query.or(`sku.ilike.%${text}%,query.ilike.%${text}%,brand.ilike.%${text}%`)
    const result = await query.order('at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + limit - 1)
    if (result.error) throw result.error
    const people = await resolvePeople(result.data.map((row) => row.user_id))
    const products = resolveActivityProducts(result.data)
    const searchCache = new Map<string, number | null>()
    const rows: ActivityRow[] = result.data.map((row, index) => ({
      ...row,
      person: people.get(row.user_id) ?? { display_name: 'Silinmiş kullanıcı', username: '', company: '', role: 'bayi' },
      product: row.kind === 'product_view' || row.kind === 'cart_add' ? products[index] : null,
      results: row.kind === 'search' ? activitySearchResults(row.query, searchCache) : null
    }))
    return { rows, hasMore: rows.length === limit }
  })
  handle('activity:people', async (range: ActivityRange): Promise<ActivityPerson[]> => {
    requireAdmin()
    const { from, to } = validateActivityRange(range)
    const rows: { user_id: string; kind: ActivityKind; platform: ActivityPlatform; at: string }[] = []
    for (let offset = 0; offset < 20_000; offset += 1000) {
      const result = await cloud().from('activity_log').select('user_id,kind,platform,at')
        .gte('at', from).lt('at', to)
        .order('at', { ascending: false }).order('id', { ascending: false })
        .range(offset, offset + 999)
      if (result.error) throw result.error
      rows.push(...result.data)
      if (result.data.length < 1000) break
    }
    const totals = new Map<string, {
      lastAt: string
      platforms: Set<ActivityPlatform>
      events: number
      searches: number
      productViews: number
      cartAdds: number
      orders: number
    }>()
    for (const row of rows) {
      const value = totals.get(row.user_id) ?? {
        lastAt: row.at,
        platforms: new Set<ActivityPlatform>(),
        events: 0,
        searches: 0,
        productViews: 0,
        cartAdds: 0,
        orders: 0
      }
      if (row.at > value.lastAt) value.lastAt = row.at
      value.platforms.add(row.platform)
      value.events += 1
      if (row.kind === 'search') value.searches += 1
      if (row.kind === 'product_view') value.productViews += 1
      if (row.kind === 'cart_add') value.cartAdds += 1
      if (row.kind === 'order') value.orders += 1
      totals.set(row.user_id, value)
    }
    const people = await resolvePeople([...totals.keys()])
    return [...totals].flatMap(([userId, total]) => {
      const person = people.get(userId)
      return person ? [{
        user_id: userId,
        display_name: person.display_name,
        username: person.username,
        company: person.company,
        role: person.role,
        lastAt: total.lastAt,
        platforms: [...total.platforms],
        events: total.events,
        searches: total.searches,
        productViews: total.productViews,
        cartAdds: total.cartAdds,
        orders: total.orders
      }] : []
    }).sort((a, b) => b.lastAt.localeCompare(a.lastAt) || a.display_name.localeCompare(b.display_name, 'tr'))
  })
  handle('activity:profile', async ({ userId, ...range }: { userId: string } & ActivityRange): Promise<ActivityProfile> => {
    requireAdmin()
    if (typeof userId !== 'string' || !userId.trim()) throw new Error('Kullanıcı seçilmelidir.')
    const { from, to } = validateActivityRange(range)
    const resolved = (await resolvePeople([userId])).get(userId)
    if (!resolved) throw new Error('Kullanıcı bulunamadı.')
    const fetched: ActivityLogRow[] = []
    let truncated = false
    for (let offset = 0; offset <= 5000; offset += 1000) {
      const pageSize = offset === 5000 ? 1 : 1000
      const result = await cloud().from('activity_log').select('*')
        .eq('user_id', userId).gte('at', from).lt('at', to)
        .order('at', { ascending: false }).order('id', { ascending: false })
        .range(offset, offset + pageSize - 1)
      if (result.error) throw result.error
      if (offset === 5000) {
        truncated = result.data.length > 0
        break
      }
      fetched.push(...result.data)
      if (result.data.length < pageSize) break
    }
    const rows = fetched.slice(0, 5000).reverse()
    let firstActivity = rows[0]?.at ?? null
    let lastLogin = [...rows].reverse().find((row) => row.kind === 'login')?.at ?? null
    if (truncated) {
      const first = await cloud().from('activity_log').select('at')
        .eq('user_id', userId).gte('at', from).lt('at', to)
        .order('at', { ascending: true }).order('id', { ascending: true }).limit(1).maybeSingle()
      if (first.error) throw first.error
      firstActivity = first.data?.at ?? firstActivity
      if (!lastLogin) {
        const login = await cloud().from('activity_log').select('at')
          .eq('user_id', userId).eq('kind', 'login').gte('at', from).lt('at', to)
          .order('at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle()
        if (login.error) throw login.error
        lastLogin = login.data?.at ?? null
      }
    }
    const productRows = rows.filter((row) => row.kind === 'product_view' || row.kind === 'cart_add')
    const localProducts = resolveActivityProducts(productRows)
    const productByEventId = new Map(productRows.map((row, index) => [row.id, localProducts[index]]))
    const searchCache = new Map<string, number | null>()
    const events: ProfileEvent[] = rows.map((row) => ({
      id: row.id,
      at: row.at,
      kind: row.kind,
      platform: row.platform,
      sku: row.sku,
      brand: row.brand,
      query: row.query,
      qty: row.qty,
      order_id: row.order_id,
      order_no: typeof row.detail?.order_no === 'string' || typeof row.detail?.order_no === 'number' ? String(row.detail.order_no) : null,
      restored: row.detail?.restored === true,
      product: productByEventId.get(row.id) ?? null,
      results: row.kind === 'search' ? activitySearchResults(row.query, searchCache) : null
    }))
    const sessionsAscending: ProfileSession[] = []
    for (const event of events) {
      const previous = sessionsAscending.at(-1)
      const gap = previous ? new Date(event.at).getTime() - new Date(previous.end).getTime() : Infinity
      if (!previous || gap > 30 * 60_000 || previous.platform !== event.platform) {
        sessionsAscending.push({ start: event.at, end: event.at, platform: event.platform, events: [event] })
      } else {
        previous.end = event.at
        previous.events.push(event)
      }
    }
    const searches = new Map<string, { query: string; count: number; results: number | null; lastAt: string; viewedAfter: boolean }>()
    for (const event of events) {
      if (event.kind !== 'search' || !event.query.trim()) continue
      const key = activityQueryKey(event.query)
      const item = searches.get(key) ?? { query: event.query.trim(), count: 0, results: event.results, lastAt: event.at, viewedAfter: false }
      item.count += 1
      if (event.at >= item.lastAt) {
        item.query = event.query.trim()
        item.results = event.results
        item.lastAt = event.at
      }
      searches.set(key, item)
    }
    for (const session of sessionsAscending) {
      let viewedAfter = false
      for (let index = session.events.length - 1; index >= 0; index -= 1) {
        const event = session.events[index]
        if (event.kind === 'product_view') viewedAfter = true
        else if (event.kind === 'search' && event.query.trim() && viewedAfter) {
          const item = searches.get(activityQueryKey(event.query))
          if (item) item.viewedAfter = true
        }
      }
    }
    const orderIds = [...new Set(events.filter((event) => event.kind === 'order' && event.order_id !== null).map((event) => event.order_id as number))]
    const orderedIds = new Set<number>()
    const orderedSkus = new Set<string>()
    for (let offset = 0; offset < orderIds.length; offset += 500) {
      const result = await cloud().from('order_items').select('product_id,sku').in('order_id', orderIds.slice(offset, offset + 500))
      if (result.error) throw result.error
      for (const item of result.data) {
        if (item.product_id !== null) orderedIds.add(item.product_id)
        else if (item.sku) orderedSkus.add(normalize(item.sku))
      }
    }
    const productTotals = new Map<string, {
      key: string
      product: ProfileProduct | null
      sku: string
      brand: string
      views: number
      cartAdds: number
      cartQty: number
      ordered: boolean
      lastAt: string
      productId: number | null
    }>()
    for (const event of events) {
      if (event.kind !== 'product_view' && event.kind !== 'cart_add') continue
      const key = event.product ? `id:${event.product.id}` : `sku:${normalize(event.sku)}|${normalize(event.brand)}`
      const item = productTotals.get(key) ?? {
        key,
        product: event.product,
        sku: event.product?.sku || event.sku,
        brand: event.product?.brand || event.brand,
        views: 0,
        cartAdds: 0,
        cartQty: 0,
        ordered: false,
        lastAt: event.at,
        productId: event.product?.id ?? null
      }
      if (event.kind === 'product_view') item.views += 1
      else {
        item.cartAdds += 1
        item.cartQty += event.qty ?? 1
      }
      if (event.at > item.lastAt) item.lastAt = event.at
      productTotals.set(key, item)
    }
    for (const item of productTotals.values()) {
      item.ordered = (item.productId !== null && orderedIds.has(item.productId)) || (!!item.sku && orderedSkus.has(normalize(item.sku)))
    }
    const platformCounts = new Map<ActivityPlatform, number>()
    for (const event of events) platformCounts.set(event.platform, (platformCounts.get(event.platform) ?? 0) + 1)
    const activeDays = new Set(events.map((event) => new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date(event.at))))
    const heat = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
    const weekdays = new Map([['Mon', 0], ['Tue', 1], ['Wed', 2], ['Thu', 3], ['Fri', 4], ['Sat', 5], ['Sun', 6]])
    const istanbulTime = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Istanbul', weekday: 'short', hour: '2-digit', hourCycle: 'h23' })
    for (const event of events) {
      const parts = Object.fromEntries(istanbulTime.formatToParts(new Date(event.at)).map((part) => [part.type, part.value]))
      const day = weekdays.get(parts.weekday)
      const hour = Number(parts.hour)
      if (day !== undefined && Number.isInteger(hour) && hour >= 0 && hour < 24) heat[day][hour] += 1
    }
    const orderCount = new Set(events.filter((event) => event.kind === 'order').map((event) => event.order_id === null ? `event:${event.id}` : `order:${event.order_id}`)).size
    const viewedKeys = new Set(events.filter((event) => event.kind === 'product_view').map((event) =>
      event.product ? `id:${event.product.id}` : `sku:${normalize(event.sku)}|${normalize(event.brand)}`
    ))
    return {
      person: { user_id: userId, display_name: resolved.display_name, username: resolved.username, company: resolved.company, role: resolved.role },
      firstActivity,
      lastActivity: rows.at(-1)?.at ?? null,
      lastLogin,
      truncated,
      totals: {
        sessions: sessionsAscending.length,
        activeDays: activeDays.size,
        searches: events.filter((event) => event.kind === 'search').length,
        zeroSearches: events.filter((event) => event.kind === 'search' && event.results === 0).length,
        productViews: events.filter((event) => event.kind === 'product_view').length,
        uniqueProducts: viewedKeys.size,
        cartAdds: events.filter((event) => event.kind === 'cart_add').length,
        cartQty: events.filter((event) => event.kind === 'cart_add').reduce((sum, event) => sum + (event.qty ?? 1), 0),
        orders: orderCount
      },
      platforms: [...platformCounts].map(([platform, count]) => ({ platform, events: count })).sort((a, b) => b.events - a.events),
      sessions: sessionsAscending.reverse(),
      products: [...productTotals.values()].map(({ productId: _productId, ...item }) => item).sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
      searches: [...searches.values()].sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
      heat
    }
  })
  handle('traffic:summary', async (query: TrafficSummaryQuery): Promise<TrafficSummary> => {
    requireAdmin()
    if (!query || !trafficSources.has(query.source)) throw new Error('Geçersiz trafik kaynağı.')
    const from = new Date(query.from)
    const to = new Date(query.to)
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from >= to || to.getTime() - from.getTime() > 92 * 86400_000) {
      throw new Error('Trafik tarih aralığı geçersiz.')
    }
    const result = await cloud().rpc('traffic_summary', {
      p_source: query.source,
      p_from: from.toISOString(),
      p_to: to.toISOString()
    })
    if (result.error) throw result.error
    return result.data as unknown as TrafficSummary
  })
  handle('traffic:pages', async (query: TrafficSummaryQuery): Promise<TrafficPageRow[]> => {
    requireAdmin()
    const { from, to } = validateTrafficRange(query)
    const result = await cloud().rpc('traffic_pages', {
      p_source: query.source,
      p_from: from,
      p_to: to
    })
    if (result.error) throw result.error
    return result.data ?? []
  })
  handle('traffic:visitors', async (query: TrafficVisitorQuery): Promise<TrafficVisitorPage> => {
    requireAdmin()
    const { from, to } = validateTrafficRange(query)
    if (!['recent', 'hot', 'active', 'cart', 'abandoned'].includes(query.sort)) throw new Error('Ziyaretçi sıralaması geçersiz.')
    const search = typeof query.search === 'string' ? query.search.trim().replace(/[%_\\]/g, '').slice(0, 60) : ''
    const offset = Number.isSafeInteger(query.offset) ? Math.max(0, Math.min(1_000_000, query.offset ?? 0)) : 0
    const result = await cloud().rpc('traffic_visitors', {
      p_source: query.source,
      p_from: from,
      p_to: to,
      p_sort: query.sort,
      p_search: search,
      p_offset: offset
    })
    if (result.error) throw result.error
    const rows = result.data ?? []
    return { rows, hasMore: rows.length === 100 }
  })
  handle('traffic:label', async (input: { site: TrafficSite; visitor: string; label: string; note: string }): Promise<void> => {
    const admin = requireAdmin()
    if (!input || !trafficSites.has(input.site) || typeof input.visitor !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(input.visitor)) {
      throw new Error('Ziyaretçi bilgisi geçersiz.')
    }
    if (typeof input.label !== 'string' || typeof input.note !== 'string') throw new Error('Etiket bilgisi geçersiz.')
    const label = input.label.trim()
    const note = input.note.trim()
    if (label.length > 80 || note.length > 500) throw new Error('Etiket veya not izin verilen uzunluğu aşıyor.')
    if (!label && !note) {
      const result = await cloud().from('visitor_labels').delete().eq('site', input.site).eq('visitor', input.visitor)
      if (result.error) throw result.error
      return
    }
    const result = await cloud().from('visitor_labels').upsert({
      site: input.site,
      visitor: input.visitor,
      label,
      note,
      updated_at: new Date().toISOString(),
      updated_by: admin.user.id
    }, { onConflict: 'site,visitor' })
    if (result.error) throw result.error
  })
  handle('traffic:referrers', async (query: TrafficSummaryQuery): Promise<TrafficReferrerRow[]> => {
    requireAdmin()
    const { from, to } = validateTrafficRange(query)
    const result = await cloud().rpc('traffic_referrers', {
      p_source: query.source,
      p_from: from,
      p_to: to
    })
    if (result.error) throw result.error
    return result.data ?? []
  })
  handle('traffic:lostProducts', async (query: TrafficSummaryQuery): Promise<TrafficLostProductRow[]> => {
    requireAdmin()
    const { from, to } = validateTrafficRange(query)
    const result = await cloud().rpc('traffic_lost_products', {
      p_source: query.source,
      p_from: from,
      p_to: to
    })
    if (result.error) throw result.error
    return result.data ?? []
  })
  handle('traffic:journey', async (query: TrafficJourneyQuery): Promise<{ rows: SiteActivityRow[]; truncated: boolean }> => {
    requireAdmin()
    if (!query || (query.site !== undefined && !trafficSites.has(query.site))) throw new Error('Geçersiz site.')
    const visitor = query.visitor?.trim()
    const org = query.org?.trim()
    if (!visitor && !org) throw new Error('Ziyaretçi veya şirket seçilmelidir.')
    if (visitor && !/^[A-Za-z0-9_-]{8,64}$/.test(visitor)) throw new Error('Ziyaretçi bilgisi geçersiz.')
    if (org && org.length > 255) throw new Error('Şirket bilgisi geçersiz.')
    const { from, to } = validateActivityRange(query)
    const fetched: SiteActivityRow[] = []
    let truncated = false
    for (let offset = 0; offset <= 2000; offset += 1000) {
      const pageSize = offset === 2000 ? 1 : 1000
      let activityQuery = cloud().from('site_activity').select('*').gte('at', from).lt('at', to)
      if (query.site) activityQuery = activityQuery.eq('site', query.site)
      if (visitor) activityQuery = activityQuery.eq('visitor', visitor)
      if (org) activityQuery = activityQuery.eq('org', org)
      const result = await activityQuery
        .order('at', { ascending: false }).order('id', { ascending: false })
        .range(offset, offset + pageSize - 1)
      if (result.error) throw result.error
      if (offset === 2000) {
        truncated = result.data.length > 0
        break
      }
      fetched.push(...result.data)
      if (result.data.length < pageSize) break
    }
    const ascending = fetched.slice(0, 2000).reverse()
    const rows: SiteActivityRow[] = []
    const previousByKey = new Map<string, number>()
    for (const row of ascending) {
      const key = [row.visitor, row.kind, row.path, row.sku, row.query].join('\u0000')
      const at = new Date(row.at).getTime()
      const previous = previousByKey.get(key)
      if (previous !== undefined && at - previous <= 2000) continue
      rows.push(row)
      previousByKey.set(key, at)
    }
    return { rows: await attachTrafficLabels(rows), truncated }
  })
  handle('traffic:recent', async (query: TrafficRecentQuery) => {
    requireAdmin()
    if (!query || (query.site !== undefined && !trafficSites.has(query.site))) throw new Error('Geçersiz site.')
    const offset = Number.isFinite(query.offset) ? Math.max(0, Math.min(1_000_000, Math.floor(query.offset))) : 0
    let activityQuery = cloud().from('site_activity').select('*')
    if (query.site) activityQuery = activityQuery.eq('site', query.site)
    if (query.city) activityQuery = activityQuery.eq('city', query.city)
    if (query.org) activityQuery = activityQuery.eq('org', query.org)
    if (query.path?.trim()) activityQuery = activityQuery.eq('path', query.path.trim().slice(0, 300))
    if (query.visitor?.trim()) {
      const visitor = query.visitor.trim()
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(visitor)) throw new Error('Ziyaretçi bilgisi geçersiz.')
      activityQuery = activityQuery.eq('visitor', visitor)
    }
    const result = await activityQuery
      .order('at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + 49)
    if (result.error) throw result.error
    return { rows: await attachTrafficLabels(result.data), hasMore: result.data.length === 50 }
  })
  handle('stock:log', async (filters: StockLogQuery) => {
    requireAdmin()
    const { offset, limit } = pageBounds(filters.offset, filters.limit)
    let query = cloud().from('stock_log').select('*')
    if (filters.sku?.trim()) query = query.ilike('sku', `%${filters.sku.trim().replace(/[%_,()]/g, ' ')}%`)
    if (filters.userId) query = query.eq('user_id', filters.userId)
    if (filters.source) query = query.eq('source', filters.source)
    if (filters.from) query = query.gte('at', dateBoundary(filters.from))
    if (filters.to) query = query.lte('at', dateBoundary(filters.to, true))
    const result = await query.order('at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + limit - 1)
    if (result.error) throw result.error
    const people = await resolvePeople(result.data.map((row) => row.user_id))
    const rows: StockLogRow[] = result.data.map((row) => ({
      ...row,
      person: row.user_id ? people.get(row.user_id) ?? { display_name: 'Silinmiş kullanıcı', username: '', company: '' } : { display_name: '—', username: '', company: '' }
    }))
    return { rows, hasMore: rows.length === limit }
  })
  handle('auth:session', async () => {
    if (!session) await restoreSession()
    return { session, notice: session ? null : sessionExpiredNotice }
  })
  handle('auth:changePassword', ({ current, next }) => changePassword(requireRole().user.username, current, next))
  handle('clipboard:writeText', (text) => {
    requireRole()
    if (typeof text !== 'string' || Buffer.byteLength(text, 'utf8') > 2 * 1024 * 1024) throw new Error('Kopyalanacak metin çok büyük.')
    clipboard.writeText(text)
  })
  handle('clipboard:write', ({ text, html }) => {
    requireRole()
    if (typeof text !== 'string' || Buffer.byteLength(text, 'utf8') > 2 * 1024 * 1024 ||
      (html !== undefined && (typeof html !== 'string' || Buffer.byteLength(html, 'utf8') > 2 * 1024 * 1024))) {
      throw new Error('Kopyalanacak içerik çok büyük.')
    }
    if (html === undefined) clipboard.write({ text })
    else clipboard.write({ text, html })
  })

  handle('products:search', (f) => {
    const s = requireRole()
    const r = searchProducts(s.user.role === 'admin' ? f : { ...f, includeInactive: false })
    return { ...r, items: sanitizeProducts(r.items) }
  })
  handle('products:facets', (f) => {
    requireRole()
    return productFacets(f)
  })
  handle('products:get', (id) => {
    requireRole()
    const p = getProduct(id)
    return p ? sanitizeProducts([p])[0] : p
  })
  handle('products:variants', (id) => sanitizeProducts(productVariants(id)))
  handle('products:bySkus', (skus) => {
    requireRole()
    return sanitizeProducts(productsBySkus(skus))
  })
  handle('products:save', async (p) => {
    requireRole('admin')
    const r = await saveProduct(p)
    broadcast('products:changed')
    return r
  })
  handle('products:priceSource', async ({ id, source }) => {
    requireRole('admin')
    await setPriceSource(id, source)
    broadcast('products:changed')
  })
  handle('products:delete', async (id) => {
    requireRole('admin')
    await deleteProduct(id)
    broadcast('products:changed')
  })
  handle('products:bulkUpdate', async (rows) => {
    requireRole('admin')
    const r = await bulkUpdateProducts(rows)
    broadcast('products:changed')
    return r
  })
  handle('products:bulkDelete', async (ids) => {
    requireRole('admin')
    await deleteProducts(ids)
    broadcast('products:changed')
  })
  handle('products:duplicates', () => {
    requireRole('admin')
    return duplicateGroups()
  })
  handle('products:similar', ({ sku, brand, box, excludeId }) => {
    requireRole('admin')
    return similarProducts(sku, brand, box, excludeId)
  })
  handle('products:merge', async (input) => {
    requireRole('admin')
    const r = await mergeProducts(input)
    broadcast('products:changed')
    return r
  })
  handle('products:quickEntry', async (rows) => {
    requireRole('admin')
    const r = await quickEntry(rows)
    broadcast('products:changed')
    return r
  })
  handle('products:exportExcel', async (f, e) => {
    requirePerm('export')
    const path = await saveDialog(BrowserWindow.fromWebContents(e.sender), 'urunler.xlsx', 'xlsx', 'Excel')
    if (!path) return null
    productsToXlsx(sanitizeProducts(allProductsForExport(f)), path)
    return path
  })

  // Customers, orders and users are read straight from the cloud; RLS scopes dealers to their own rows.
  handle('customers:list', async ({ q }) => {
    const s = requireRole()
    const all = await listCustomers(q)
    if (s.user.role === 'admin' || hasPerm(s.user, 'all_orders')) return all
    return s.user.customer_id !== null ? all.filter((c) => c.id === s.user.customer_id) : []
  })
  handle('customers:get', (id) => {
    const s = requireRole()
    if (s.user.role !== 'admin' && !hasPerm(s.user, 'all_orders') && s.user.customer_id !== id) {
      throw new Error('Bu işlem için yetkiniz yok.')
    }
    return getCustomer(id)
  })
  handle('customers:profile', async (p) => {
    const s = requireRole()
    if (s.user.customer_id === null) throw new Error('Bu hesaba bağlı bir cari kart yok.')
    const customer = await updateMyCompany(p)
    session = { ...s, customer }
    broadcast('customers:changed')
    return session
  })
  handle('customers:save', async (c) => {
    requireRole('admin')
    const r = await saveCustomer(c)
    broadcast('customers:changed')
    return r
  })
  handle('customers:createWithLogin', async ({ customer, login: dealerLogin }) => {
    requireRole('admin')
    const r = await createDealerAccount(customer, dealerLogin)
    broadcast('customers:changed')
    broadcast('users:changed')
    return r
  })
  handle('customers:delete', async (id) => {
    requireRole('admin')
    await deleteCustomer(id)
    broadcast('customers:changed')
  })

  handle('orders:list', (o) => {
    const s = requireRole()
    const canSeeAll = s.user.role === 'admin' || hasPerm(s.user, 'all_orders')
    if (!canSeeAll && s.user.customer_id === null) return []
    const scopedOpts = canSeeAll ? o : { ...o, customer_id: s.user.customer_id ?? undefined }
    return listOrders(scopedOpts)
  })
  const scopedOrder = async (id: number): Promise<Order | null> => {
    const s = requireRole()
    const o = await getOrder(id)
    if (!o) return null
    const canSeeAll = s.user.role === 'admin' || hasPerm(s.user, 'all_orders')
    if (!canSeeAll && o.customer_id !== s.user.customer_id) throw new Error('Bu siparişi görüntüleme yetkiniz yok.')
    return o
  }
  handle('orders:get', (id) => scopedOrder(id))
  handle('orders:create', async (input) => {
    const s = requireRole()
    const customer_id = s.user.role === 'admin' ? input.customer_id : s.user.customer_id
    const r = await createOrder({ ...input, customer_id })
    logActivity({ kind: 'order', order_id: r.id, detail: { order_no: r.order_no } })
    pullProducts().catch(() => undefined)
    broadcast('orders:changed')
    return r
  })
  handle('orders:setStatus', async ({ id, status }) => {
    const s = requireRole()
    if (s.user.role !== 'admin' && status !== 'iptal') throw new Error('Sipariş durumunu yalnızca yöneticiler değiştirebilir.')
    const r = await setOrderStatus(id, status)
    logActivity({ kind: 'order', order_id: r.id, detail: { order_no: r.order_no, status } })
    pullProducts().catch(() => undefined)
    broadcast('orders:changed')
    return r
  })
  handle('orders:exportExcel', async (id, e) => {
    requireRole('admin')
    const o = await getOrder(id)
    if (!o) throw new Error('Sipariş bulunamadı.')
    const path = await saveDialog(BrowserWindow.fromWebContents(e.sender), `${o.order_no}.xlsx`, 'xlsx', 'Excel')
    if (!path) return null
    orderToXlsx(o, path)
    return path
  })
  handle('orders:print', async (id, e) => {
    const o = await scopedOrder(id)
    if (!o) throw new Error('Sipariş bulunamadı.')
    const parent = BrowserWindow.fromWebContents(e.sender) ?? undefined
    const win = new BrowserWindow({ show: false, parent, webPreferences: { sandbox: true } })
    const cleanup = (): void => {
      if (!win.isDestroyed()) win.destroy()
    }
    const timeout = setTimeout(cleanup, 60_000)
    win.webContents.once('did-fail-load', () => {
      clearTimeout(timeout)
      cleanup()
    })
    try {
      await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(orderHtml(o, getSettings())))
      win.webContents.print({ printBackground: true }, () => {
        clearTimeout(timeout)
        cleanup()
      })
    } catch (err) {
      clearTimeout(timeout)
      cleanup()
      throw err
    }
  })

  handle('users:list', () => {
    requireRole('admin')
    return listUsers()
  })
  handle('users:save', async (u) => {
    requireRole('admin')
    const r = await saveUser(u)
    broadcast('users:changed')
    return r
  })
  handle('users:delete', async (id) => {
    requireRole('admin')
    await deleteUser(id)
    broadcast('users:changed')
  })
  handle('users:revealPassword', (id) => {
    requireAdmin()
    return revealPassword(id)
  })
  handle('users:approve', async (id) => {
    requireRole('admin')
    const r = await approveUser(id)
    broadcast('users:changed')
    return r
  })
  handle('users:attach', async ({ userId, customerId }) => {
    requireRole('admin')
    const r = await attachUser(userId, customerId)
    broadcast('users:changed')
    broadcast('customers:changed')
    return r
  })

  handle('settings:get', () => getSettings())
  handle('settings:set', async (patch) => {
    const s = requireRole()
    const shared = Object.keys(patch).some((k) => !isLocalSetting(k))
    if (shared && s.user.role !== 'admin') throw new Error('Bu ayarı yalnızca yönetici değiştirebilir.')
    const out = shared ? await setSettings(patch) : setLocalSettings(patch)
    if (session) {
      const changed = setStoragePolicy(session.user, out.show_prices_to_dealers)
      if (changed) {
        pullProducts(true)
          .then(() => broadcast('products:changed'))
          .catch(() => broadcast('products:changed'))
      }
    }
    nativeTheme.themeSource = out.theme === 'dark' || out.theme === 'contrast' ? 'dark' : out.theme === 'light' ? 'light' : 'system'
    if (patch.background_notifications !== undefined && s.user.role === 'admin') setBackgroundMode(out.background_notifications)
    broadcast('settings:changed')
    return out
  })

  handle('dashboard:stats', async () => {
    requireRole()
    const s = await dashboardStats()
    return { ...s, lowStock: sanitizeProducts(s.lowStock) }
  })

  handle('import:pick', async (_a, e) => {
    requireRole('admin')
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender)!, {
      properties: ['openFile'],
      filters: [
        { name: 'Excel / CSV', extensions: ['xlsx', 'xls', 'xlsm', 'csv', 'txt'] },
        { name: 'Tüm dosyalar', extensions: ['*'] }
      ]
    })
    if (r.canceled || !r.filePaths[0]) return null
    return previewFile(r.filePaths[0])
  })
  handle('import:run', async (opts) => {
    requireRole('admin')
    const r = await runImport(opts)
    broadcast('products:changed')
    return r
  })
  handle('import:logs', () => {
    requireRole('admin')
    return importLogs()
  })
  handle('import:template', async (_a, e) => {
    requirePerm('export')
    const path = await saveDialog(BrowserWindow.fromWebContents(e.sender), 'stok-sablonu.xlsx', 'xlsx', 'Excel')
    if (!path) return null
    templateXlsx(path)
    return path
  })

  handle('app:info', () => ({ version: app.getVersion(), dbPath: dbPath(), platform: process.platform }))
  handle('app:checkUpdates', () => requestUpdateCheck())
  handle('app:installUpdate', () => installUpdateNow())
  handle('media:upload', async (folder, e) => {
    requireAdmin()
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender)!, {
      properties: ['openFile'],
      filters: [{ name: 'Fotoğraf', extensions: ['jpg', 'jpeg', 'png'] }]
    })
    if (r.canceled || !r.filePaths[0]) return null
    return uploadMedia(folder, r.filePaths[0])
  })
  handle('app:openPath', () => {
    requireAdmin()
    void shell.openPath(dirname(dbPath()))
  })
  handle('app:openExternal', async (url) => {
    if (!isAllowedExternal(url)) throw new Error('Bu bağlantı açılamaz.')
    await shell.openExternal(url)
  })
  handle('app:openStoreUpdates', () => shell.openExternal('ms-windows-store://downloadsandupdates'))
  handle('app:syncStatus', () => syncStatus())
  handle('app:flushOutbox', async () => {
    requireRole()
    await flush()
    if (!syncStatus().pending) await pullProducts().catch((error) => console.warn('Stok eşitleme başarısız.', error))
    return syncStatus()
  })
  handle('app:discardFailedOps', () => {
    requireRole('admin')
    return discardFailedOps()
  })
  handle('app:resync', async () => {
    requireRole()
    const n = await pullProducts(true)
    broadcast('products:changed')
    return n
  })
  handle('update:state', () => updateState())
  handle('app:seedDemo', async (n) => {
    requireRole('admin')
    const r = await seedDemo(n)
    broadcast('products:changed')
    return r
  })
  handle('app:purgeProducts', async () => {
    requireRole('admin')
    const n = await purgeAllProducts()
    await pullProducts(true).catch(() => undefined)
    broadcast('products:changed')
    return n
  })
}
