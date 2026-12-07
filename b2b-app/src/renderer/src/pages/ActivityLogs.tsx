import type { ActivityKind, ActivityPerson, ActivityPlatform, ActivityRange, ActivityRow, Customer, StockLogRow, TrafficSource, User } from '@shared/types'
import { CalendarDays, Eye, LogIn, PackageCheck, RefreshCw, Search, ShoppingCart } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ActivityCustomers } from '@/components/ActivityCustomers'
import { ActivityAvatar, ActivityBrandPlate, ActivityPlatformChip, personSecondaryDetails } from '@/components/ActivityPrimitives'
import { Empty, LoadError, Spinner } from '@/components/ui'
import { api, onEvent } from '@/lib/api'
import { num } from '@/lib/format'
import { useApp } from '@/store/app'
import { distinctProductName } from '@/components/trafficDisplay'
import { TrafficView } from './TrafficView'

type Tab = 'customers' | 'activity' | 'stock'
type Period = 1 | 7 | 30 | 90 | 'custom'
type DayGroup<T extends { at: string }> = { key: string; label: string; rows: T[] }

const periods: [Period, string][] = [[1, 'Bugün'], [7, '7 gün'], [30, '30 gün'], [90, '90 gün'], ['custom', 'Özel tarih']]
const kinds: [ActivityKind, string][] = [['login', 'Giriş'], ['search', 'Arama'], ['product_view', 'Ürün görüntüleme'], ['cart_add', 'Sepete ekleme'], ['order', 'Sipariş']]
const platforms: [ActivityPlatform, string][] = [['windows', 'Windows'], ['android', 'Android'], ['ios', 'iPhone'], ['web', 'Web']]
const stockSources: [string, string][] = [['order', 'Sipariş'], ['order_status', 'Sipariş durumu'], ['merge', 'Birleştirme'], ['stock_screen', 'Stok yönetimi'], ['adjust', 'Stok düzeltme'], ['new_product', 'Yeni ürün'], ['manual', 'Elle / Excel']]
const sourceTabs: [TrafficSource, string][] = [['all', 'Genel'], ['app', 'Yamansa Rulman Uygulama'], ['yamansarulman', 'Yamansa Rulman Web'], ['rulmansitesi', 'Rulman Sitesi Web'], ['teknikkesici', 'Teknik Kesici Web']]
const kindIcons: Record<ActivityKind, LucideIcon> = { login: LogIn, search: Search, product_view: Eye, cart_add: ShoppingCart, order: PackageCheck }
const dayMs = 86_400_000

function istanbulDay(value: number): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value))
  const date = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${date.year}-${date.month}-${date.day}`
}

function dayStart(value: string): number {
  return new Date(`${value}T00:00:00+03:00`).getTime()
}

function dayString(value: number): string {
  return istanbulDay(value)
}

function rangeFor(period: Period, customFrom: string, customTo: string): { range: ActivityRange; fromDate: string; toDate: string } {
  const today = istanbulDay(Date.now())
  if (period === 'custom') {
    const toDate = customTo || today
    const fromDate = customFrom || dayString(dayStart(toDate) - 29 * dayMs)
    const from = dayStart(fromDate)
    const to = dayStart(toDate) + dayMs
    return { range: { from: new Date(from).toISOString(), to: new Date(to).toISOString() }, fromDate, toDate }
  }
  const to = dayStart(today) + dayMs
  const from = to - period * dayMs
  return {
    range: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
    fromDate: dayString(from),
    toDate: today
  }
}

function instantText(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
}

function dateKey(value: string): string {
  return istanbulDay(new Date(value).getTime())
}

function dayLabel(value: string): string {
  const key = dateKey(value)
  const today = istanbulDay(Date.now())
  if (key === today) return 'Bugün'
  if (key === dayString(dayStart(today) - dayMs)) return 'Dün'
  const year = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(new Date(value))
  const thisYear = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(new Date())
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    ...(year !== thisYear ? { year: 'numeric' as const } : {})
  }).format(new Date(value))
}

function groupByDay<T extends { at: string }>(rows: T[]): DayGroup<T>[] {
  const groups: DayGroup<T>[] = []
  for (const row of rows) {
    const key = dateKey(row.at)
    const last = groups.at(-1)
    if (last?.key === key) last.rows.push(row)
    else groups.push({ key, label: dayLabel(row.at), rows: [row] })
  }
  return groups
}

function activityDescription(row: ActivityRow): string {
  if (row.kind === 'login') return row.detail?.restored === true ? 'Uygulamayı açtı' : 'Giriş yaptı'
  if (row.kind === 'search') return `“${row.query || 'Boş arama'}” aradı`
  if (row.kind === 'product_view') return 'Ürüne baktı'
  if (row.kind === 'cart_add') return 'Sepete ekledi'
  const orderNo = row.detail?.order_no
  return `Sipariş verdi${orderNo ? ` · ${String(orderNo)}` : row.order_id ? ` · #${row.order_id}` : ''}`
}

function ActivityKindBadge({ kind }: { kind: ActivityKind }): ReactNode {
  const Icon = kindIcons[kind]
  return <span className={`activity-kind-badge activity-kind-${kind}`} aria-hidden="true"><Icon size={14} /></span>
}

function PeriodControls({ period, setPeriod, customFrom, customTo, setCustomFrom, setCustomTo }: {
  period: Period
  setPeriod: (period: Period) => void
  customFrom: string
  customTo: string
  setCustomFrom: (value: string) => void
  setCustomTo: (value: string) => void
}): ReactNode {
  return <div className="activity-period-toolbar">
    <div className="traffic-periods" role="group" aria-label="Hareket dönemini seç">
      {periods.map(([value, label]) => <button key={value} type="button" className={`btn sm ${period === value ? 'primary' : ''}`} aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
    </div>
    <span className="activity-period-caption">İstanbul saatine göre</span>
    {period === 'custom' && <div className="activity-custom-dates">
      <label className="activity-date"><CalendarDays size={14} aria-hidden /><span className="sr-only">Başlangıç tarihi</span><input className="input sm" type="date" aria-label="Başlangıç tarihi" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} /></label>
      <span aria-hidden>–</span>
      <label className="activity-date"><CalendarDays size={14} aria-hidden /><span className="sr-only">Bitiş tarihi</span><input className="input sm" type="date" aria-label="Bitiş tarihi" value={customTo} onChange={(event) => setCustomTo(event.target.value)} /></label>
    </div>}
  </div>
}

function ActivityDescription({ row, onKind, onSku }: { row: ActivityRow; onKind: () => void; onSku: () => void }): ReactNode {
  const product = row.product
  const sku = product?.sku || row.sku
  const brand = product?.brand || row.brand
  return <span className="activity-description">
    <button className="activity-kind-btn" type="button" title="Bu hareket türüne filtrele" onClick={onKind}><ActivityKindBadge kind={row.kind} /></button>
    {row.kind === 'search'
      ? <span className="activity-description-main">
        <span>{activityDescription(row)}</span>
        {row.results === 0 ? <span className="activity-result-pill danger">Katalogda yok</span> : row.results === null || row.results === undefined ? null : <span className="activity-result-pill">{num(row.results)} sonuç</span>}
      </span>
      : row.kind === 'product_view' || row.kind === 'cart_add'
        ? <span className="activity-description-main activity-description-product">
          <ActivityBrandPlate brand={brand ?? ''} />
          <span className="activity-action-label">{row.kind === 'cart_add' ? 'Sepete ekledi' : 'Ürüne baktı'}</span>
          {sku ? <button className="activity-product-feed-link" type="button" onClick={onSku}>
            <b>{sku}</b>{distinctProductName(product?.name, sku) && <small>{distinctProductName(product?.name, sku)}</small>}
          </button> : <span>{activityDescription(row)}</span>}
          {row.kind === 'cart_add' && <span className="activity-qty-pill">+{num(row.qty ?? 1)} adet</span>}
        </span>
        : <span className={`activity-description-main${row.kind === 'order' ? ' activity-description-order' : ''}`}>{activityDescription(row)}</span>}
  </span>
}

export function ActivityLogs(): ReactNode {
  const toast = useApp((state) => state.toast)
  const [sourceTab, setSourceTab] = useState<TrafficSource>('all')
  const [tab, setTab] = useState<Tab>('customers')
  const [users, setUsers] = useState<User[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [feedUserId, setFeedUserId] = useState('')
  const [profileUserId, setProfileUserId] = useState('')
  const [kind, setKind] = useState('')
  const [hideLogins, setHideLogins] = useState(true)
  const [platform, setPlatform] = useState('')
  const [text, setText] = useState('')
  const [debouncedText, setDebouncedText] = useState('')
  const [period, setPeriod] = useState<Period>(30)
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [stockFrom, setStockFrom] = useState('')
  const [stockTo, setStockTo] = useState('')
  const [sku, setSku] = useState('')
  const [stockSource, setStockSource] = useState('')
  const [activityOffset, setActivityOffset] = useState(0)
  const [stockOffset, setStockOffset] = useState(0)
  const [activityHasMore, setActivityHasMore] = useState(false)
  const [stockHasMore, setStockHasMore] = useState(false)
  const [activityRefresh, setActivityRefresh] = useState(0)
  const [stockRefresh, setStockRefresh] = useState(0)
  const [peopleRefresh, setPeopleRefresh] = useState(0)
  const [people, setPeople] = useState<ActivityPerson[]>([])
  const [peopleLoading, setPeopleLoading] = useState(true)
  const [peopleError, setPeopleError] = useState('')
  const peopleRange = useRef('')
  const [activity, setActivity] = useState<ActivityRow[]>([])
  const [stock, setStock] = useState<StockLogRow[]>([])
  const [activityLoading, setActivityLoading] = useState(true)
  const [stockLoading, setStockLoading] = useState(true)
  const [activityError, setActivityError] = useState('')
  const [stockError, setStockError] = useState('')
  const [periodRefresh, setPeriodRefresh] = useState(0)
  const selectedRange = useMemo(() => rangeFor(period, customFrom, customTo), [period, customFrom, customTo])
  const activityGroups = useMemo(() => groupByDay(activity), [activity])
  const stockGroups = useMemo(() => groupByDay(stock), [stock])
  const companyById = useMemo(() => new Map(customers.map((customer) => [customer.id, customer.name])), [customers])

  useEffect(() => {
    if (sourceTab !== 'app') return
    void api('activity:open', undefined)
    api('users:list', undefined).then(setUsers).catch((error: Error) => toast(error.message, 'error'))
    api('customers:list', { q: '' }).then(setCustomers).catch((error: Error) => toast(error.message, 'error'))
  }, [sourceTab, toast])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedText(text.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [text])

  useEffect(() => {
    setActivityOffset(0)
    setActivityHasMore(false)
  }, [feedUserId, kind, platform, hideLogins, selectedRange.range.from, selectedRange.range.to, debouncedText])

  useEffect(() => {
    setStockOffset(0)
    setStockHasMore(false)
  }, [feedUserId, stockFrom, stockTo, sku, stockSource])

  useEffect(() => {
    if (sourceTab !== 'app' || tab !== 'customers') return
    let cancelled = false
    const key = `${selectedRange.range.from}:${selectedRange.range.to}`
    if (peopleRange.current !== key) setPeople([])
    setPeopleLoading(true)
    setPeopleError('')
    api('activity:people', selectedRange.range)
      .then((rows) => { if (!cancelled) { peopleRange.current = key; setPeople(rows) } })
      .catch((error: Error) => { if (!cancelled) { peopleRange.current = key; setPeopleError(error.message || 'Müşteriler alınamadı.'); setPeople([]) } })
      .finally(() => { if (!cancelled) setPeopleLoading(false) })
    return () => { cancelled = true }
  }, [sourceTab, tab, selectedRange.range, peopleRefresh, periodRefresh])

  useEffect(() => {
    if (sourceTab !== 'app' || tab !== 'activity') return
    let cancelled = false
    setActivityError('')
    setActivityLoading(true)
    api('activity:list', {
      userId: feedUserId || undefined,
      kind: (kind || undefined) as ActivityKind | undefined,
      hideLogin: hideLogins,
      platform: (platform || undefined) as ActivityPlatform | undefined,
      from: selectedRange.range.from,
      to: selectedRange.range.to,
      text: debouncedText || undefined,
      offset: activityOffset,
      limit: 50
    }).then((page) => {
      if (cancelled) return
      setActivity((previous) => {
        if (!activityOffset) return page.rows
        const seen = new Set(previous.map((row) => row.id))
        return [...previous, ...page.rows.filter((row) => !seen.has(row.id))]
      })
      setActivityHasMore(page.hasMore)
      setActivityLoading(false)
    }).catch((error: Error) => {
      if (!cancelled) { setActivityError(error.message || 'Hareketler alınamadı.'); setActivityLoading(false) }
    })
    return () => { cancelled = true }
  }, [sourceTab, tab, feedUserId, kind, platform, hideLogins, selectedRange.range, debouncedText, activityOffset, activityRefresh])

  useEffect(() => {
    if (sourceTab !== 'app' || tab !== 'stock') return
    let cancelled = false
    setStockError('')
    setStockLoading(true)
    api('stock:log', {
      sku: sku || undefined,
      userId: feedUserId || undefined,
      source: stockSource || undefined,
      from: stockFrom || undefined,
      to: stockTo || undefined,
      offset: stockOffset,
      limit: 50
    }).then((page) => {
      if (cancelled) return
      setStock((previous) => {
        if (!stockOffset) return page.rows
        const seen = new Set(previous.map((row) => row.id))
        return [...previous, ...page.rows.filter((row) => !seen.has(row.id))]
      })
      setStockHasMore(page.hasMore)
      setStockLoading(false)
    }).catch((error: Error) => {
      if (!cancelled) { setStockError(error.message || 'Stok hareketleri alınamadı.'); setStockLoading(false) }
    })
    return () => { cancelled = true }
  }, [sourceTab, tab, feedUserId, stockSource, stockFrom, stockTo, sku, stockOffset, stockRefresh])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (sourceTab !== 'app' || document.visibilityState !== 'visible') return
      if (tab === 'customers') setPeopleRefresh((value) => value + 1)
      if (tab === 'activity' && activityOffset === 0) setActivityRefresh((value) => value + 1)
      if (tab === 'stock' && stockOffset === 0) setStockRefresh((value) => value + 1)
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [sourceTab, tab, activityOffset, stockOffset])

  useEffect(() => {
    const reload = (): void => {
      if (sourceTab !== 'app') return
      if (tab === 'customers') setPeopleRefresh((value) => value + 1)
      if (tab === 'activity') { setActivityOffset(0); setActivityRefresh((value) => value + 1) }
      if (tab === 'stock') { setStockOffset(0); setStockRefresh((value) => value + 1) }
    }
    window.addEventListener('online', reload)
    const offSync = onEvent('sync:changed', reload)
    return () => {
      window.removeEventListener('online', reload)
      offSync()
    }
  }, [sourceTab, tab])

  const filterPerson = <select className="select sm activity-person-filter" aria-label="Kişi filtresi" value={feedUserId} onChange={(event) => setFeedUserId(event.target.value)}>
    <option value="">Tüm kişiler</option>
    {users.map((user) => <option key={user.id} value={user.id}>{user.display_name || user.username}{user.customer_id ? ` · ${companyById.get(user.customer_id) ?? ''}` : ''}</option>)}
  </select>
  const hasMore = tab === 'activity' ? activityHasMore : stockHasMore
  const refreshNow = (): void => {
    if (tab === 'activity') { setActivityOffset(0); setActivityRefresh((value) => value + 1) }
    else if (tab === 'stock') { setStockOffset(0); setStockRefresh((value) => value + 1) }
    else { setPeopleRefresh((value) => value + 1); setPeriodRefresh((value) => value + 1) }
  }
  const openProfile = (userId: string): void => {
    peopleRange.current = ''
    setPeople([])
    setPeopleLoading(true)
    setPeopleError('')
    setProfileUserId(userId)
    setTab('customers')
  }
  const onSourceKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const index = sourceTabs.findIndex(([key]) => key === sourceTab)
    const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + sourceTabs.length) % sourceTabs.length
    setSourceTab(sourceTabs[next][0])
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
  }

  return <section className="activity-page">
    <div className="tabs traffic-source-tabs" role="tablist" aria-label="Hareket kaynağı" onKeyDown={onSourceKeyDown}>
      {sourceTabs.map(([key, label]) => <button className="tab" type="button" role="tab" aria-selected={sourceTab === key} tabIndex={sourceTab === key ? 0 : -1} key={key} onClick={() => setSourceTab(key)}>{label}</button>)}
    </div>
    {sourceTab !== 'app'
      ? <TrafficView source={sourceTab} />
      : <>
        <div className="tabs activity-subtabs" role="tablist" aria-label="Uygulama hareketleri">
          <button className="tab" type="button" role="tab" aria-selected={tab === 'customers'} onClick={() => setTab('customers')}>Müşteriler</button>
          <button className="tab" type="button" role="tab" aria-selected={tab === 'activity'} onClick={() => setTab('activity')}>Tüm hareketler</button>
          <button className="tab" type="button" role="tab" aria-selected={tab === 'stock'} onClick={() => setTab('stock')}>Stok hareketleri</button>
        </div>
        {tab !== 'stock' && <PeriodControls period={period} setPeriod={setPeriod} customFrom={customFrom} customTo={customTo} setCustomFrom={setCustomFrom} setCustomTo={setCustomTo} />}
        {tab === 'customers'
          ? <ActivityCustomers
            people={people}
            peopleLoading={peopleLoading}
            peopleReady={peopleRange.current === `${selectedRange.range.from}:${selectedRange.range.to}`}
            peopleError={peopleError}
            selectedUserId={profileUserId}
            onSelectUser={setProfileUserId}
            range={selectedRange.range}
            refreshKey={peopleRefresh + periodRefresh}
            onRetry={refreshNow}
          />
          : tab === 'activity'
            ? <>
              <div className="activity-filters">
                {filterPerson}
                <select className="select sm" aria-label="Hareket türü" value={kind} onChange={(event) => setKind(event.target.value)}>
                  <option value="">Tüm hareketler</option>
                  {kinds.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <select className="select sm" aria-label="Platform" value={platform} onChange={(event) => setPlatform(event.target.value)}>
                  <option value="">Tüm platformlar</option>
                  {platforms.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <label className="activity-personnel-toggle activity-hide-logins"><input type="checkbox" checked={hideLogins} onChange={(event) => setHideLogins(event.target.checked)} /> Giriş kayıtlarını gizle</label>
                <input className="input sm activity-text-filter" aria-label="Ürün kodu veya arama" placeholder="Ürün kodu veya arama" value={text} onChange={(event) => setText(event.target.value)} />
                <button className="btn sm activity-refresh" type="button" onClick={refreshNow}><RefreshCw size={15} aria-hidden /> Yenile</button>
              </div>
              <div className="activity-table-wrap">
                {activityError
                  ? <LoadError message={activityError} onRetry={refreshNow} />
                  : <table className="table activity-table">
                    <thead><tr><th>Zaman</th><th>Kişi</th><th>Platform</th><th>Hareket</th></tr></thead>
                    <tbody>{activityGroups.map((group) => <Fragment key={group.key}>
                      <tr className="activity-day-row"><th colSpan={4} scope="rowgroup">{group.label}</th></tr>
                      {group.rows.map((row) => {
                        const displayName = row.person.display_name || row.person.username || 'Silinmiş kullanıcı'
                        const details = personSecondaryDetails(displayName, row.person.company, row.person.username)
                        const secondary = [details.company, details.username].filter(Boolean).join(' · ')
                        return <tr key={row.id}>
                        <td><time>{instantText(row.at)}</time></td>
                        <td className="activity-person">
                          <button className="activity-person-btn activity-feed-person" type="button" title="Bu kişinin müşteri profilini aç" onClick={() => openProfile(row.user_id)}>
                            <ActivityAvatar name={displayName} />
                            <span><b>{displayName}</b><small>{secondary}</small></span>
                          </button>
                        </td>
                        <td><ActivityPlatformChip platform={row.platform} /></td>
                        <td><ActivityDescription
                          row={row}
                          onKind={() => setKind((current) => current === row.kind ? '' : row.kind)}
                          onSku={() => { setText(row.product?.sku || row.sku || ''); setActivityOffset(0) }}
                        /></td>
                      </tr>})}
                    </Fragment>)}</tbody>
                  </table>}
                {activityLoading && <p className="activity-empty" role="status"><Spinner label="Hareketler yükleniyor" /></p>}
                {!activityLoading && !activityError && !activity.length && <Empty title="Kayıt bulunamadı" />}
              </div>
            </>
            : <>
              <div className="activity-filters">
                <input className="input sm" aria-label="Ürün kodu ara" placeholder="Ürün kodu" value={sku} onChange={(event) => setSku(event.target.value)} />
                {filterPerson}
                <select className="select sm" aria-label="Stok kaynağı" value={stockSource} onChange={(event) => setStockSource(event.target.value)}>
                  <option value="">Tüm kaynaklar</option>
                  {stockSources.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <label className="activity-date"><CalendarDays size={14} aria-hidden /><input className="input sm" type="date" aria-label="Başlangıç tarihi" value={stockFrom} onChange={(event) => setStockFrom(event.target.value)} /></label>
                <label className="activity-date"><CalendarDays size={14} aria-hidden /><input className="input sm" type="date" aria-label="Bitiş tarihi" value={stockTo} onChange={(event) => setStockTo(event.target.value)} /></label>
                <button className="btn sm activity-refresh" type="button" onClick={refreshNow}><RefreshCw size={15} aria-hidden /> Yenile</button>
              </div>
              <div className="activity-table-wrap">
                {stockError
                  ? <LoadError message={stockError} onRetry={refreshNow} />
                  : <table className="table activity-table stock-activity-table">
                    <thead><tr><th>Zaman</th><th>Ürün</th><th>Eski → Yeni</th><th>Fark</th><th>Kim</th><th>Kaynak</th></tr></thead>
                    <tbody>{stockGroups.map((group) => <Fragment key={group.key}>
                      <tr className="activity-day-row"><th colSpan={6} scope="rowgroup">{group.label}</th></tr>
                      {group.rows.map((row) => {
                        const displayName = row.person.display_name || row.person.username || '—'
                        const details = personSecondaryDetails(displayName, row.person.company, row.person.username)
                        const secondary = [details.company, details.username].filter(Boolean).join(' · ')
                        return <tr key={row.id}>
                        <td><time>{instantText(row.at)}</time></td>
                        <td><b>{row.sku}</b><small>{[row.brand, row.box].filter(Boolean).join(' · ')}</small></td>
                        <td>{row.old_stock ?? '—'} → {row.new_stock}</td>
                        <td className={row.delta > 0 ? 'activity-positive' : row.delta < 0 ? 'activity-negative' : ''}>{row.delta > 0 ? '+' : ''}{row.delta}</td>
                        <td className="activity-person">{row.user_id && row.source !== 'order_status'
                          ? <button className="activity-person-btn" type="button" title="Bu kişinin müşteri profilini aç" onClick={() => openProfile(row.user_id ?? '')}>
                            <b>{displayName}</b><small>{secondary}</small>
                          </button>
                          : <><b>{displayName}</b><small>{secondary}</small></>}</td>
                        <td>{stockSources.find(([key]) => key === row.source)?.[1] ?? 'Hızlı giriş'}</td>
                      </tr>})}
                    </Fragment>)}</tbody>
                  </table>}
                {stockLoading && <p className="activity-empty" role="status"><Spinner label="Stok hareketleri yükleniyor" /></p>}
                {!stockLoading && !stockError && !stock.length && <Empty title="Stok hareketi bulunamadı" />}
              </div>
            </>}
        {hasMore && <button className="btn activity-more" type="button" onClick={() => tab === 'activity' ? setActivityOffset((value) => value + 50) : setStockOffset((value) => value + 50)}>Daha fazla yükle</button>}
      </>}
  </section>
}
