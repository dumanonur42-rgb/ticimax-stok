import type { ActivityRange, SiteActivityRow, TrafficCounts, TrafficLostProductRow, TrafficPageRow, TrafficReferrerRow, TrafficSite, TrafficSource, TrafficSummary, TrafficVisitorRow } from '@shared/types'
import { Activity, Building2, Eye, FileText, Filter, Flame, Globe, MapPin, Monitor, PackageCheck, RefreshCw, Search, ShoppingCart, Smartphone, TabletSmartphone, Tag } from 'lucide-react'
import { Fragment, useCallback, useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { PageCategory } from '@shared/sitePages'
import { pageCategory, pageCategoryLabels, pageEventDescription, pageTitle } from '@shared/sitePages'
import { api } from '@/lib/api'
import { Empty, LoadError, Spinner } from '@/components/ui'
import { useApp } from '@/store/app'
import { TrafficJourneyDrawer, type TrafficJourneyTarget } from '@/components/TrafficJourneyDrawer'
import { TrafficVisitorsView } from '@/components/TrafficVisitorsView'
import { distinctProductName, mergeTrafficProductPageRows, trafficReferrerLabel, trafficSiteLabels, visitorName } from '@/components/trafficDisplay'

type Period = 1 | 7 | 30 | 90
const periods: [Period, string][] = [[1, 'Bugün'], [7, 'Son 7 gün'], [30, 'Son 30 gün'], [90, 'Son 90 gün']]
const sourceLabels: Record<string, string> = {
  app: 'Uygulama',
  yamansarulman: 'Yamansa Rulman Web',
  rulmansitesi: 'Rulman Sitesi Web',
  teknikkesici: 'Teknik Kesici Web'
}
const kindIcons = { visit: Activity, page: FileText, search: Search, product_view: Eye, cart_add: ShoppingCart, order: PackageCheck }
const cache = new Map<string, { at: number; value: TrafficSummary }>()
const dayMs = 86_400_000

function istanbulDayStart(): number {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const date = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return new Date(`${date.year}-${date.month}-${date.day}T00:00:00+03:00`).getTime()
}

function boundaries(days: Period): { from: string; to: string; previousFrom: string; previousTo: string } {
  const today = istanbulDayStart()
  const from = today - (days - 1) * dayMs
  const to = today + dayMs
  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    previousFrom: new Date(from - days * dayMs).toISOString(),
    previousTo: new Date(from).toISOString()
  }
}

async function cachedSummary(source: TrafficSource, key: string, from: string, to: string): Promise<TrafficSummary> {
  const cacheKey = `${source}:${key}`
  const existing = cache.get(cacheKey)
  if (existing && Date.now() - existing.at < 60_000) return existing.value
  const value = await api('traffic:summary', { source, from, to })
  cache.set(cacheKey, { at: Date.now(), value })
  return value
}

function formatCount(value: number): string {
  return Number(value || 0).toLocaleString('tr-TR')
}

function visitorHeatBadge(score: number): ReactNode {
  const hot = score >= 15
  const warm = score >= 6
  return <span className={`traffic-heat-badge ${hot ? 'traffic-heat-hot' : warm ? 'traffic-heat-warm' : 'traffic-heat-cold'}`}>{hot ? 'Sıcak' : warm ? 'Ilık' : 'Soğuk'}</span>
}

function visitorReturnBadge(row: TrafficVisitorRow, rangeStart: string): ReactNode {
  const returning = new Date(row.first_seen).getTime() < new Date(rangeStart).getTime() || row.days > 1
  return returning
    ? <span className="traffic-return-badge">Tekrar gelen · {formatCount(row.days)} gün</span>
    : <span className="traffic-return-badge is-new">Yeni</span>
}

function formatDay(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).format(new Date(`${value}T12:00:00+03:00`))
}

function dayKey(value: string): string {
  const date = new Date(value)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

function chartDayLabel(value: string, includeWeekday: boolean): string {
  const date = new Date(`${value}T12:00:00+03:00`)
  const options: Intl.DateTimeFormatOptions = includeWeekday ? { weekday: 'short', timeZone: 'Europe/Istanbul' } : { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' }
  return new Intl.DateTimeFormat('tr-TR', options).format(date).replace(/\.$/, '')
}

function chartTooltip(entry: TrafficSummary['daily'][number]): string {
  return `${chartDayLabel(entry.day, false)} ${chartDayLabel(entry.day, true)} · ${formatCount(entry.visitors)} ziyaretçi · ${formatCount(entry.searches)} arama`
}

function completeDays(daily: TrafficSummary['daily'], days: number): TrafficSummary['daily'] {
  const byDay = new Map(daily.map((entry) => [entry.day, entry]))
  const istanbulToday = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const end = new Date(`${istanbulToday}T12:00:00+03:00`)
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - Math.max(1, days) + 1)
  const result: TrafficSummary['daily'] = []
  for (const date = new Date(start); date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(date)
    result.push(byDay.get(day) ?? { day, visitors: 0, searches: 0, product_views: 0, cart_adds: 0, orders: 0 })
  }
  return result
}

function mergeUnknownDevices(devices: TrafficSummary['devices']): TrafficSummary['devices'] {
  const known = new Set(['mobile', 'tablet', 'desktop'])
  const totals = new Map<string, number>()
  for (const item of devices) {
    const key = known.has(item.device) ? item.device : 'unknown'
    totals.set(key, (totals.get(key) ?? 0) + item.visitors)
  }
  return [...totals].map(([device, visitors]) => ({ device, visitors }))
}

function dayTitle(value: string): string {
  const date = new Date(value)
  const today = dayKey(new Date().toISOString())
  const yesterday = dayKey(new Date(Date.now() - dayMs).toISOString())
  const key = dayKey(value)
  return key === today ? 'Bugün' : key === yesterday ? 'Dün' : formatDay(key)
}

function recentGroups<T extends SiteActivityRow>(rows: T[]): { key: string; label: string; rows: T[] }[] {
  const groups: { key: string; label: string; rows: T[] }[] = []
  for (const row of rows) {
    const key = dayKey(row.at)
    const previous = groups.at(-1)
    if (previous?.key === key) previous.rows.push(row)
    else groups.push({ key, label: dayTitle(row.at), rows: [row] })
  }
  return groups
}

function dedupeRecentRows(current: SiteActivityRow[], incoming: SiteActivityRow[]): SiteActivityRow[] {
  const ordered = [...current, ...incoming].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime() || a.id - b.id)
  const rows: SiteActivityRow[] = []
  const previousByKey = new Map<string, number>()
  for (const row of ordered) {
    const key = [row.visitor, row.kind, row.path, row.sku, row.query].join('\u0000')
    const at = new Date(row.at).getTime()
    const previous = previousByKey.get(key)
    if (previous !== undefined && at - previous <= 2000) continue
    rows.push(row)
    previousByKey.set(key, at)
  }
  return rows.reverse()
}

function DeviceIcon({ device }: { device: string }): ReactNode {
  if (device === 'mobile') return <Smartphone size={14} />
  if (device === 'tablet') return <TabletSmartphone size={14} />
  if (device === 'desktop') return <Monitor size={14} />
  return <Globe size={14} />
}

function deviceLabel(device: string): string {
  if (device === 'mobile') return 'Mobil'
  if (device === 'desktop') return 'Masaüstü'
  if (device === 'tablet') return 'Tablet'
  return 'Bilinmiyor'
}

function sources(sources: string[]): ReactNode {
  return <span className="traffic-source-chips">{sources.map((source) => <span className="traffic-source-chip" key={source}>{sourceLabels[source] ?? source}</span>)}</span>
}

function relativeTime(value: string): string {
  const elapsed = Date.now() - new Date(value).getTime()
  if (!Number.isFinite(elapsed) || elapsed < 60_000) return 'Az önce'
  const minutes = Math.floor(elapsed / 60_000)
  if (minutes < 60) return `${minutes} dk önce`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} sa önce`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} gün önce`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} ay önce`
  return `${Math.floor(months / 12)} yıl önce`
}

function Panel({ title, icon, children, className = '' }: { title: string; icon: ReactNode; children: ReactNode; className?: string }): ReactNode {
  return <section className={`card traffic-panel ${className}`}><h3>{icon}{title}</h3>{children}</section>
}

function GeoAttribution(): ReactNode {
  const toast = useApp((state) => state.toast)
  return <p className="traffic-geo-attribution">
    Konumlar yaklaşıktır. IP konum verisi: <a href="https://db-ip.com" className="traffic-attribution-link" onClick={(event) => {
      event.preventDefault()
      api('app:openExternal', 'https://db-ip.com').catch((error: Error) => toast(error.message, 'error'))
    }}>DB-IP.com</a>
  </p>
}

function CityPanel({ rows, selected, onSelect }: { rows: TrafficSummary['cities']; selected?: string; onSelect: (city: string) => void }): ReactNode {
  const maximum = Math.max(1, ...rows.map((row) => row.visitors))
  return <Panel title="Şehirler" icon={<MapPin size={17} />} className="traffic-geo-panel">
    {rows.length ? <ol className="traffic-geo-list">{rows.map((row) =>
      <li key={row.city}>
        <button className="traffic-geo-row" type="button" aria-pressed={selected === row.city} onClick={() => onSelect(row.city)}>
          <span className="traffic-geo-main">
            <span className="traffic-geo-name">{row.city}</span>
            <span className="traffic-geo-stats">{formatCount(row.visitors)} ziyaretçi · {formatCount(row.product_views)} ürün</span>
          </span>
          <span className="traffic-geo-bar" aria-hidden><span style={{ width: `${Math.max(4, row.visitors / maximum * 100)}%` }} /></span>
        </button>
      </li>
    )}</ol> : <p className="traffic-empty">Bu dönemde şehir bilgisi yok.</p>}
    <GeoAttribution />
  </Panel>
}

function CompanyPanel({ rows, selected, onJourney, onFilter }: {
  rows: TrafficSummary['companies']
  selected?: string
  onJourney: (org: string) => void
  onFilter: (org: string) => void
}): ReactNode {
  return <Panel title="Şirket ağları" icon={<Building2 size={17} />} className="traffic-geo-panel">
    {rows.length ? <ol className="traffic-geo-list">{rows.map((row) =>
      <li className="traffic-company-list-item" key={row.org}>
        <button className="traffic-geo-row traffic-company-row" type="button" aria-label={`${row.org} ziyaretçi yolculuğunu aç`} onClick={() => onJourney(row.org)}>
          <span className="traffic-company-name"><Building2 size={15} aria-hidden />{row.org}</span>
          <span className="traffic-company-meta">{formatCount(row.visitors)} ziyaretçi · {formatCount(row.product_views)} ürün · {relativeTime(row.last_at)}</span>
          {sources(row.sources)}
        </button>
        <button className={`btn ghost icon sm traffic-company-filter${selected === row.org ? ' active' : ''}`} type="button" title={`${row.org} şirket filtresini uygula`} aria-label={`${row.org} şirket filtresini uygula`} aria-pressed={selected === row.org} onClick={() => onFilter(row.org)}><Filter size={15} aria-hidden /></button>
      </li>
    )}</ol> : <p className="traffic-empty">Bu dönemde şirket ağından giriş yok.</p>}
    <GeoAttribution />
  </Panel>
}

function TopList<T extends { count: number; sources: string[] }>({ rows, label, render }: { rows: T[]; label: (row: T) => string; render?: (row: T) => string }): ReactNode {
  if (!rows.length) return <p className="traffic-empty">Bu dönemde kayıt yok.</p>
  return <ol className="traffic-top-list">{rows.map((row, index) => {
    return <li key={`${label(row)}-${index}`}><span className="traffic-rank">{index + 1}</span><span className="traffic-top-label">{label(row)}{render && <small>{render(row)}</small>}{sources(row.sources)}</span><b>{formatCount(row.count)}</b></li>
  })}</ol>
}

function Metric({ title, value, previous, icon }: { title: string; value: number; previous: number | undefined; icon: ReactNode }): ReactNode {
  const change = previous === undefined || previous === 0 ? null : value === previous ? 0 : ((value - previous) / previous) * 100
  const changeLabel = change === 0 ? '— değişmedi' : change === null ? '' : `${change > 0 ? '▲' : '▼'} %${Math.abs(change).toFixed(0)}`
  const changeClass = change === 0 ? 'traffic-neutral' : change !== null && change > 0 ? 'traffic-up' : 'traffic-down'
  return <article className="card traffic-metric"><span className="traffic-metric-icon">{icon}</span><span className="traffic-metric-label">{title}</span><b>{formatCount(value)}</b>{change !== null && <small className={changeClass}>{changeLabel}</small>}</article>
}

function DailyChart({ daily, days }: { daily: TrafficSummary['daily']; days: number }): ReactNode {
  const values = completeDays(daily, days).slice(-90)
  const maximum = Math.max(0, ...values.map((entry) => entry.visitors))
  const width = 1000
  const baseline = 104
  const maxHeight = maximum ? 82 : 2
  const slotWidth = width / Math.max(values.length, 1)
  const barWidth = Math.max(2, Math.min(28, slotWidth * 0.62))
  const maxIndex = Math.max(0, values.findIndex((entry) => entry.visitors === maximum))
  const showEveryDay = values.length <= 14
  return <Panel title="Günlük ziyaretçi" icon={<Activity size={17} />} className="traffic-chart-panel">
    {values.length ? <div className="traffic-chart-scroll">
      <div className="traffic-chart-plot">
        <svg viewBox={`0 0 ${width} 128`} preserveAspectRatio="none" role="group" aria-label="Günlük ziyaretçi sayısı">
          <line x1="0" y1={baseline} x2={width} y2={baseline} className="traffic-chart-axis" />
          {values.map((entry, index) => {
            const height = Math.max(2, maximum ? (entry.visitors / maximum) * maxHeight : 2)
            const x = index * slotWidth + (slotWidth - barWidth) / 2
            const tooltip = chartTooltip(entry)
            return <g key={entry.day} className="traffic-chart-point" role="img" tabIndex={0} aria-label={tooltip}>
              <title>{tooltip}</title>
              <rect x={x} y={baseline - height} width={barWidth} height={height} rx="3" className="traffic-chart-bar" />
            </g>
          })}
        </svg>
        <b className={`traffic-chart-max${maxIndex === 0 ? ' at-start' : maxIndex === values.length - 1 ? ' at-end' : ''}`} style={{ left: `${((maxIndex + 0.5) / values.length) * 100}%`, top: `${Math.max(0, baseline - maxHeight - 18)}px` }}>{formatCount(maximum)}</b>
      </div>
      <div className="traffic-chart-labels" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {values.map((entry, index) => <span key={entry.day}>{showEveryDay || index % 7 === 0 ? chartDayLabel(entry.day, showEveryDay) : ''}</span>)}
      </div>
    </div> : <p className="traffic-empty">Bu dönemde ziyaret yok.</p>}
  </Panel>
}

const pageCategoryOrder: PageCategory[] = ['home', 'info', 'category', 'brand', 'product', 'search', 'cart', 'account', 'contact', 'blog']

function PagesPanel({ pages, source, category, setCategory, showAll, setShowAll, loading, error, onRetry, onSelectPage }: {
  pages: TrafficPageRow[]
  source: TrafficSource
  category: 'all' | PageCategory
  setCategory: (category: 'all' | PageCategory) => void
  showAll: boolean
  setShowAll: (show: boolean) => void
  loading: boolean
  error: string
  onRetry: () => void
  onSelectPage: (site: TrafficSite, path: string) => void
}): ReactNode {
  const available = new Set(pages.map((row) => pageCategory(row.site, row.path)))
  const categories = pageCategoryOrder.filter((item) => available.has(item))
  const filtered = pages.filter((row) => category === 'all' || pageCategory(row.site, row.path) === category)
  const visible = showAll ? filtered : filtered.slice(0, 15)
  const landingOnly = pages.length > 0 && pages.every((row) => row.views === row.landings)
  return <Panel title="Sayfalar" icon={<FileText size={17} />} className="traffic-pages-panel">
    <div className="traffic-page-categories" role="group" aria-label="Sayfa türü">
      <button type="button" className={`traffic-page-category${category === 'all' ? ' active' : ''}`} aria-pressed={category === 'all'} onClick={() => setCategory('all')}>Tümü</button>
      {categories.map((item) => <button key={item} type="button" className={`traffic-page-category${category === item ? ' active' : ''}`} aria-pressed={category === item} onClick={() => setCategory(item)}>{pageCategoryLabels[item]}</button>)}
    </div>
    {error ? <LoadError message={error} onRetry={onRetry} /> : loading && !pages.length
      ? <p className="traffic-empty" role="status"><Spinner label="Sayfalar yükleniyor" /></p>
      : !filtered.length
        ? <Empty title={pages.length ? 'Bu türde sayfa yok' : 'Sayfa kaydı bulunamadı'} hint={pages.length ? undefined : 'Seçili dönemde bilinen bir sayfa ziyareti bulunamadı.'} />
        : <div className="traffic-table-wrap"><table className="table traffic-pages-table">
          <thead><tr><th>Tür</th><th>Sayfa</th>{source === 'all' && <th>Site</th>}<th>Ziyaretçi</th><th>Görüntüleme</th><th>Giriş sayfası</th><th>Son ziyaret</th></tr></thead>
          <tbody>{visible.map((row) => {
            const kind = pageCategory(row.site, row.path)
            return <tr
              className="traffic-page-row"
              key={`${row.site}:${row.path}`}
              tabIndex={0}
              aria-label={`${pageTitle(row.title, row.path)}, ${pageCategoryLabels[kind]}`}
              onClick={() => onSelectPage(row.site, row.path)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelectPage(row.site, row.path)
                }
              }}
            >
              <td><span className="traffic-category-chip">{pageCategoryLabels[kind]}</span></td>
              <td><span className="traffic-page-title">{pageTitle(row.title, row.path)}</span><small className="traffic-page-path">{row.path}</small></td>
              {source === 'all' && <td><span className="traffic-site-chip">{sourceLabels[row.site]}</span></td>}
              <td>{formatCount(row.visitors)}</td>
              <td>{formatCount(row.views)}</td>
              <td>{formatCount(row.landings)}</td>
              <td>{new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(row.last_at))}</td>
            </tr>
          })}</tbody>
        </table></div>}
    {landingOnly && <p className="traffic-page-note">Şimdilik yalnızca siteye giriş sayfaları sayılıyor; site kodu güncellenince tüm sayfa gezintileri de görünecek.</p>}
    {filtered.length > 15 && <button className="btn sm traffic-page-toggle" type="button" onClick={() => setShowAll(!showAll)}>{showAll ? 'Daha az göster' : 'Tümünü göster'}</button>}
  </Panel>
}

function LiveVisitorsStrip({ source, onSelect }: {
  source: 'all' | TrafficSite
  onSelect: (row: TrafficVisitorRow) => void
}): ReactNode {
  const [rows, setRows] = useState<TrafficVisitorRow[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const load = useCallback(() => {
    const to = new Date()
    const from = new Date(to.getTime() - 5 * 60_000)
    setLoading(true)
    setError('')
    api('traffic:visitors', { source, from: from.toISOString(), to: to.toISOString(), sort: 'recent', offset: 0 })
      .then((result) => {
        setRows(result.rows)
        setHasMore(result.hasMore)
        setLoading(false)
      })
      .catch((caught: Error) => {
        setError(caught.message || 'Canlı ziyaretçiler alınamadı.')
        setLoading(false)
      })
  }, [source, retry])

  useEffect(() => {
    load()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [load])

  return <section className="card traffic-live-strip" aria-label="Şu an sitede">
    <h3><Globe size={17} aria-hidden />Şu an sitede ({hasMore ? '100+' : formatCount(rows.length)})</h3>
    {error ? <LoadError message={error} onRetry={() => setRetry((value) => value + 1)} />
      : loading && !rows.length ? <p className="traffic-empty" role="status"><Spinner label="Canlı ziyaretçiler yükleniyor" /></p>
        : !rows.length ? <p className="traffic-empty">Son 5 dakikada etkin ziyaretçi yok.</p>
          : <div className="traffic-live-list">{rows.map((row) => {
            const nickname = visitorName(row.visitor)
            const primary = row.label || row.org || nickname
            const current = row.last_kind === 'product_view'
              ? row.last_title || row.last_path
              : pageTitle(row.last_title, row.last_path)
            return <button type="button" className="traffic-live-chip" key={`${row.site}:${row.visitor}`} onClick={() => onSelect(row)}>
              <span className="traffic-live-chip-name">{row.label ? <Tag size={13} aria-hidden /> : row.org ? <Building2 size={13} aria-hidden /> : null}{primary}</span>
              {primary !== nickname && <small>{nickname}</small>}
              <span className="traffic-live-current">{current || 'Sayfa bilgisi yok'}</span>
              <span className="traffic-referrer-chip">{trafficReferrerLabel(row.referrer)}</span>
              <span className="traffic-visitor-list-badges">{visitorHeatBadge(row.score)}{visitorReturnBadge(row, new Date(Date.now() - 5 * 60_000).toISOString())}</span>
              <span className="traffic-live-device"><DeviceIcon device={row.device} />{deviceLabel(row.device)}</span>
              {source === 'all' && <span className="traffic-site-chip">{trafficSiteLabels[row.site]}</span>}
            </button>
          })}</div>}
  </section>
}

function InsightVisitorButton({ row, source, range, onSelect, abandoned = false }: {
  row: TrafficVisitorRow
  source: 'all' | TrafficSite
  range: ActivityRange
  onSelect: (row: TrafficVisitorRow) => void
  abandoned?: boolean
}): ReactNode {
  const nickname = visitorName(row.visitor)
  const primary = row.label || row.org || nickname
  return <button type="button" className="traffic-insight-visitor" onClick={() => onSelect(row)}>
    <span className="traffic-insight-visitor-name">{row.label ? <Tag size={13} aria-hidden /> : row.org ? <Building2 size={13} aria-hidden /> : null}<b>{primary}</b></span>
    {primary !== nickname && <small>{nickname}</small>}
    <span className="traffic-insight-visitor-meta">
      <span>{row.city || deviceLabel(row.device)}</span>
      <span className="traffic-referrer-chip">{trafficReferrerLabel(row.referrer)}</span>
      {source === 'all' && <span className="traffic-site-chip">{trafficSiteLabels[row.site]}</span>}
    </span>
    <span className="traffic-visitor-list-badges">{visitorHeatBadge(row.score)}{visitorReturnBadge(row, range.from)}</span>
    {abandoned
      ? <small className="traffic-insight-cart-names">{(row.cart_names ?? []).join(' · ') || 'Ürün adı bulunamadı'}</small>
      : null}
  </button>
}

function TrafficInsights({ source, range, refresh, onSelectVisitor }: {
  source: 'all' | TrafficSite
  range: ActivityRange
  refresh: number
  onSelectVisitor: (row: TrafficVisitorRow) => void
}): ReactNode {
  const [hot, setHot] = useState<TrafficVisitorRow[]>([])
  const [abandoned, setAbandoned] = useState<TrafficVisitorRow[]>([])
  const [referrers, setReferrers] = useState<TrafficReferrerRow[]>([])
  const [lostProducts, setLostProducts] = useState<TrafficLostProductRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    Promise.all([
      api('traffic:visitors', { source, ...range, sort: 'hot', offset: 0 }),
      api('traffic:visitors', { source, ...range, sort: 'abandoned', offset: 0 }),
      api('traffic:referrers', { source, ...range }),
      api('traffic:lostProducts', { source, ...range })
    ]).then(([hotPage, abandonedPage, referrerRows, lostRows]) => {
      if (cancelled) return
      setHot(hotPage.rows.slice(0, 8))
      setAbandoned(abandonedPage.rows.slice(0, 8))
      setReferrers(referrerRows)
      setLostProducts(lostRows)
      setLoading(false)
    }).catch((caught: Error) => {
      if (!cancelled) { setError(caught.message || 'Ziyaretçi içgörüleri alınamadı.'); setLoading(false) }
    })
    return () => { cancelled = true }
  }, [source, range.from, range.to, refresh, retry])

  const onlyKnownSources = referrers.every((row) =>
    !row.referrer || row.referrer === 'yamansarulman' || row.referrer === 'rulmansitesi' || row.referrer === 'teknikkesici'
  )
  const loadingState = <p className="traffic-empty" role="status"><Spinner label="Ziyaretçi içgörüleri yükleniyor" /></p>
  const retryView = <LoadError message={error} onRetry={() => setRetry((value) => value + 1)} />

  return <>
    <Panel title="Sıcak ziyaretçiler" icon={<Flame size={17} />} className="traffic-insight-panel">
      {error ? retryView : loading && !hot.length ? loadingState : hot.length
        ? <ol className="traffic-insight-list">{hot.map((row) => <li key={`${row.site}:${row.visitor}`}><InsightVisitorButton row={row} source={source} range={range} onSelect={onSelectVisitor} /></li>)}</ol>
        : <p className="traffic-empty">Bu dönemde sıcak ziyaretçi yok.</p>}
    </Panel>
    <Panel title="Sepette bırakanlar" icon={<ShoppingCart size={17} />} className="traffic-insight-panel">
      {error ? retryView : loading && !abandoned.length ? loadingState : abandoned.length
        ? <ol className="traffic-insight-list">{abandoned.map((row) => <li key={`${row.site}:${row.visitor}`}><InsightVisitorButton row={row} source={source} range={range} onSelect={onSelectVisitor} abandoned /></li>)}</ol>
        : <p className="traffic-empty">Sepette bırakılan ziyaretçi yok.</p>}
    </Panel>
    <Panel title="Nereden geliyorlar" icon={<Globe size={17} />} className="traffic-insight-panel">
      {error ? retryView : loading && !referrers.length ? loadingState : referrers.length
        ? <>
          <ol className="traffic-insight-list traffic-referrer-list">{referrers.slice(0, 8).map((row) => <li key={row.referrer || 'direct'}>
            <span className="traffic-referrer-name">{trafficReferrerLabel(row.referrer)}</span>
            <small>{formatCount(row.visitors)} ziyaretçi · {formatCount(row.visits)} giriş</small>
          </li>)}</ol>
          {onlyKnownSources && <p className="traffic-page-note">Google, Instagram gibi kaynaklar site kodu güncellenince görünecek.</p>}
        </>
        : <p className="traffic-empty">Bu dönemde yönlendiren kaynak yok.</p>}
    </Panel>
    <Panel title="Çok bakılıp sepete eklenmeyenler" icon={<Eye size={17} />} className="traffic-insight-panel">
      {error ? retryView : loading && !lostProducts.length ? loadingState : lostProducts.length
        ? <ol className="traffic-insight-list traffic-lost-products">{lostProducts.slice(0, 8).map((row) => <li key={`${row.site}:${row.sku}`}>
          <span><b>{row.name || row.sku}</b><small>{row.sku}{source === 'all' && ` · ${trafficSiteLabels[row.site]}`}</small></span>
          <small>{formatCount(row.visitors)} ziyaretçi · {formatCount(row.views)} görüntüleme</small>
        </li>)}</ol>
        : <p className="traffic-empty">Sepete eklenmeden kalan popüler ürün yok.</p>}
    </Panel>
  </>
}

function RecentActivity({ site, city, org, path, refresh, onClearCity, onClearOrg, onClearPath, onJourney, onFilterOrg }: {
  site: TrafficSite | null
  city?: string
  org?: string
  path?: string
  refresh: number
  onClearCity: () => void
  onClearOrg: () => void
  onClearPath: () => void
  onJourney: (target: TrafficJourneyTarget) => void
  onFilterOrg: (org: string) => void
}): ReactNode {
  const [rows, setRows] = useState<SiteActivityRow[]>([])
  const [pageCount, setPageCount] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let cancelled = false
    setLoaded(false)
    setError('')
    const offsets = Array.from({ length: pageCount }, (_, index) => index * 50)
    Promise.all(offsets.map((offset) => api('traffic:recent', {
      ...(site ? { site } : {}),
      ...(city ? { city } : {}),
      ...(org ? { org } : {}),
      ...(path ? { path } : {}),
      offset
    }))).then((pages) => {
      if (cancelled) return
      setRows(dedupeRecentRows([], pages.flatMap((page) => page.rows)))
      setHasMore(pages.at(-1)?.hasMore ?? false)
      setLoaded(true)
    }).catch((error: Error) => { if (!cancelled) { setLoaded(true); setError(error.message || 'Hareketler alınamadı.') } })
    return () => { cancelled = true }
  }, [site, city, org, path, pageCount, retry, refresh])
  const displayRows = useMemo(() => mergeTrafficProductPageRows(rows), [rows])
  const groups = useMemo(() => recentGroups(displayRows), [displayRows])
  return <Panel title="Son hareketler" icon={<Activity size={17} />} className="traffic-recent-panel">
    {(city || org || path) && <div className="traffic-filter-chips">
      {city && <button type="button" className="traffic-filter-chip" onClick={onClearCity} aria-label={`Şehir filtresini kaldır: ${city}`}>Şehir: {city} ×</button>}
      {org && <button type="button" className="traffic-filter-chip" onClick={onClearOrg} aria-label={`Şirket filtresini kaldır: ${org}`}>Şirket: {org} ×</button>}
      {path && <button type="button" className="traffic-filter-chip" onClick={onClearPath} aria-label={`Sayfa filtresini kaldır: ${path}`}>Sayfa: {pageTitle('', path)} ×</button>}
    </div>}
    {error ? <LoadError message={error} onRetry={() => setRetry((value) => value + 1)} /> : !loaded && !rows.length ? <p className="traffic-empty" role="status"><Spinner label="Hareketler yükleniyor" /></p> : !rows.length ? <p className="traffic-empty">{city || org || path ? 'Bu filtreyle eşleşen hareket yok.' : site ? 'Bu siteden henüz hareket gelmedi. Site kodu kurulunca burada görünecek.' : 'Bu sitelerde henüz hareket yok.'}</p> :
      <div className="traffic-recent-list">{groups.map((group) => <Fragment key={group.key}>
        <h4>{group.label}</h4>{group.rows.map((row) => {
          const Icon = kindIcons[row.kind]
          const nickname = visitorName(row.visitor)
          const displayName = row.label || row.org || nickname
          const pageEvent = row.kind === 'visit' || row.kind === 'page'
          const category = pageEvent ? pageCategory(row.site, row.path) : null
          const productName = distinctProductName(row.name, row.sku)
          const detail = row.kind === 'visit' || row.kind === 'page'
            ? pageEventDescription(row.site, row.path, row.kind, row.name)
            : row.kind === 'search'
              ? `“${row.query || 'Boş arama'}” aradı`
              : row.kind === 'product_view'
                ? `Ürüne baktı${productName ? ` · ${productName}` : ''}${row.sku ? ` · ${row.sku}` : ''}`
                : row.kind === 'cart_add'
                  ? `${[productName, row.sku].filter(Boolean).join(' · ') || 'Ürün'} sepete eklendi${row.qty !== null && row.qty !== undefined ? ` (${formatCount(row.qty)} adet)` : ''}`
                  : 'Sipariş verildi'
          return <article className="traffic-recent-row" key={row.id}>
            <span className={`activity-kind-badge activity-kind-${row.kind}`} aria-hidden="true"><Icon size={14} /></span>
            <span className="traffic-recent-detail">
              <span>{detail}</span>
              {category && <span className="traffic-category-chip">{pageCategoryLabels[category]}</span>}
              {row.kind === 'product_view' && row.siteEntry && <span className="traffic-category-chip traffic-site-entry-pill">Siteye giriş</span>}
              {row.sku && row.kind !== 'product_view' && row.kind !== 'cart_add' ? <small>{row.sku}</small> : row.path && !pageEvent ? <small>{row.path}</small> : null}
              {pageEvent && row.path && <small className="traffic-recent-path">{row.path}</small>}
            </span>
            <span className="traffic-visitor">
              <span className="traffic-visitor-actions">
                <button className="traffic-visitor-name" type="button" onClick={() => row.label
                  ? onJourney({ site: row.site, visitor: row.visitor })
                  : row.org ? onJourney({ site: row.site, org: row.org }) : onJourney({ site: row.site, visitor: row.visitor })}>
                  {row.label ? <Tag size={14} aria-hidden /> : row.org ? <Building2 size={14} aria-hidden /> : null}{displayName}
                </button>
                {row.org && <button className="btn ghost icon sm traffic-row-filter" type="button" title={`${row.org} filtresini uygula`} aria-label={`${row.org} filtresini uygula`} onClick={() => onFilterOrg(row.org)}><Filter size={13} aria-hidden /></button>}
              </span>
              {displayName !== nickname && <small className="traffic-visitor-nickname">{nickname}</small>}
              <small className="traffic-referrer-chip">{trafficReferrerLabel(row.referrer)}</small>
              <small>{row.city && <>{row.city}<span aria-hidden> · </span></>}<DeviceIcon device={row.device} />{deviceLabel(row.device)}</small>
            </span>
            <time>{new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(row.at))}</time>
          </article>
        })}</Fragment>)}</div>}
    {hasMore && <button className="btn sm traffic-load-more" type="button" disabled={!loaded} onClick={() => setPageCount((value) => value + 1)}>{loaded ? 'Daha fazla yükle' : 'Yükleniyor…'}</button>}
  </Panel>
}

export function TrafficView({ source }: { source: TrafficSource }): ReactNode {
  const [period, setPeriod] = useState<Period>(7)
  const [subTab, setSubTab] = useState<'overview' | 'visitors'>('overview')
  const [refresh, setRefresh] = useState(0)
  const [summary, setSummary] = useState<TrafficSummary | null>(null)
  const [previous, setPrevious] = useState<TrafficSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [cityFilter, setCityFilter] = useState<string>()
  const [companyFilter, setCompanyFilter] = useState<string>()
  const [pages, setPages] = useState<TrafficPageRow[]>([])
  const [pagesLoading, setPagesLoading] = useState(true)
  const [pagesError, setPagesError] = useState('')
  const [pagesRetry, setPagesRetry] = useState(0)
  const [pageCategoryFilter, setPageCategoryFilter] = useState<'all' | PageCategory>('all')
  const [showAllPages, setShowAllPages] = useState(false)
  const [pathFilter, setPathFilter] = useState<string>()
  const [pathSiteFilter, setPathSiteFilter] = useState<TrafficSite>()
  const [journeyTarget, setJourneyTarget] = useState<TrafficJourneyTarget | null>(null)
  const [requestedVisitor, setRequestedVisitor] = useState<TrafficVisitorRow | null>(null)
  const site = source === 'all' || source === 'app' ? null : source as TrafficSite
  const range = useMemo(() => boundaries(period), [period, refresh])
  const journeyRange = useMemo<ActivityRange>(() => ({ from: range.from, to: range.to }), [range.from, range.to])
  const closeJourney = useCallback(() => setJourneyTarget(null), [])
  const consumeRequestedVisitor = useCallback(() => setRequestedVisitor(null), [])
  const openVisitor = useCallback((row: TrafficVisitorRow) => {
    setJourneyTarget(null)
    setRequestedVisitor(row)
    setSubTab('visitors')
  }, [])
  const onSubTabKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next: 'overview' | 'visitors' = subTab === 'overview' ? 'visitors' : 'overview'
    setSubTab(next)
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-traffic-tab="${next}"]`)?.focus()
  }, [subTab])

  useEffect(() => {
    setCityFilter(undefined)
    setCompanyFilter(undefined)
    setPathFilter(undefined)
    setPathSiteFilter(undefined)
    setPageCategoryFilter('all')
    setShowAllPages(false)
    setJourneyTarget(null)
  }, [source, period])

  useEffect(() => {
    setSubTab('overview')
    setRequestedVisitor(null)
  }, [source])

  useEffect(() => {
    if (source !== 'app' && subTab === 'visitors') {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setLoadError('')
    Promise.all([
      cachedSummary(source, `${period}:${range.from}`, range.from, range.to),
      cachedSummary(source, `${period}:${range.previousFrom}`, range.previousFrom, range.previousTo)
    ]).then(([current, past]) => {
      if (!cancelled) { setSummary(current); setPrevious(past); setLoading(false) }
    }).catch((error: Error) => { if (!cancelled) { setLoading(false); setLoadError(error.message || 'Trafik verileri alınamadı.') } })
    return () => { cancelled = true }
  }, [source, period, range, refresh, subTab])

  useEffect(() => {
    if (source === 'app' || subTab === 'visitors') {
      setPages([])
      setPagesLoading(false)
      return
    }
    let cancelled = false
    setPagesLoading(true)
    setPagesError('')
    api('traffic:pages', { source, from: range.from, to: range.to })
      .then((rows) => {
        if (!cancelled) { setPages(rows); setPagesLoading(false) }
      })
      .catch((error: Error) => {
        if (!cancelled) { setPagesError(error.message || 'Sayfa verileri alınamadı.'); setPagesLoading(false) }
      })
    return () => { cancelled = true }
  }, [source, range, pagesRetry, subTab])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      cache.delete(`${source}:${period}:${range.from}`)
      cache.delete(`${source}:${period}:${range.previousFrom}`)
      setRefresh((value) => value + 1)
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [source, period, range])

  function refreshNow(): void {
    cache.delete(`${source}:${period}:${range.from}`)
    cache.delete(`${source}:${period}:${range.previousFrom}`)
    setRefresh((value) => value + 1)
  }

  function selectPage(pageSite: TrafficSite, path: string): void {
    setPathSiteFilter(pageSite)
    setPathFilter(path)
    window.requestAnimationFrame(() => document.querySelector('.traffic-recent-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function filterCompany(org: string): void {
    setCompanyFilter((current) => current === org ? undefined : org)
    setCityFilter(undefined)
  }

  const counts = summary?.totals
  const prior = previous?.totals
  const metric = (title: string, key: keyof TrafficCounts, icon: ReactNode): ReactNode =>
    <Metric title={title} value={counts?.[key] ?? 0} previous={prior?.[key]} icon={icon} />

  return <section className="traffic-view">
    <div className="traffic-toolbar">
      <div className="traffic-periods" role="group" aria-label="Trafik dönemini seç">
        {periods.map(([days, label]) => <button key={days} className={`btn sm ${period === days ? 'primary' : ''}`} aria-pressed={period === days} onClick={() => setPeriod(days)}>{label}</button>)}
      </div>
      <span className="traffic-period-caption">{period === 1 ? 'İstanbul saatine göre bugün' : `${period} günlük dönem · İstanbul saati`}</span>
      <button className="btn sm activity-refresh" onClick={refreshNow}><RefreshCw size={15} aria-hidden /> Yenile</button>
    </div>
    {source !== 'app' && <div className="tabs traffic-subtabs" role="tablist" aria-label="Web trafiği görünümleri" onKeyDown={onSubTabKeyDown}>
      <button type="button" role="tab" data-traffic-tab="overview" tabIndex={subTab === 'overview' ? 0 : -1} aria-selected={subTab === 'overview'} className={`tab${subTab === 'overview' ? ' active' : ''}`} onClick={() => setSubTab('overview')}>Genel bakış</button>
      <button type="button" role="tab" data-traffic-tab="visitors" tabIndex={subTab === 'visitors' ? 0 : -1} aria-selected={subTab === 'visitors'} className={`tab${subTab === 'visitors' ? ' active' : ''}`} onClick={() => setSubTab('visitors')}>Ziyaretçiler</button>
    </div>}
    {source !== 'app' && subTab === 'visitors'
      ? <TrafficVisitorsView
        key={source}
        source={source}
        range={journeyRange}
        refresh={refresh}
        requestedVisitor={requestedVisitor}
        onRequestedVisitorHandled={consumeRequestedVisitor}
      />
      : <>
        {source !== 'app' && <LiveVisitorsStrip source={source} onSelect={openVisitor} />}
        <div className="traffic-metrics">
          {metric('Ziyaretçi', 'visitors', <Globe size={18} />)}
          {metric('Arama', 'searches', <Search size={18} />)}
          {metric('Ürün görüntüleme', 'product_views', <Eye size={18} />)}
          {metric('Sepete ekleme', 'cart_adds', <ShoppingCart size={18} />)}
          {metric('Sipariş', 'orders', <PackageCheck size={18} />)}
        </div>
        {loadError && <LoadError message={loadError} onRetry={refreshNow} />}
        {loading && <p className="traffic-loading" role="status">Trafik verileri yükleniyor…</p>}
        {summary && <>
          <DailyChart daily={summary.daily} days={period} />
          {source !== 'app' && <PagesPanel
            pages={pages}
            source={source}
            category={pageCategoryFilter}
            setCategory={setPageCategoryFilter}
            showAll={showAllPages}
            setShowAll={setShowAllPages}
            loading={pagesLoading}
            error={pagesError}
            onRetry={() => setPagesRetry((value) => value + 1)}
            onSelectPage={selectPage}
          />}
          <div className="traffic-panels">
            <Panel title="En çok aranan" icon={<Search size={17} />}><TopList rows={summary.topSearches} label={(row) => row.term} render={(row) => `${formatCount(row.people)} ziyaretçi`} /></Panel>
            <Panel title="En çok bakılan ürünler" icon={<Eye size={17} />}><TopList rows={summary.topProducts} label={(row) => `${row.sku}${row.label ? ` · ${row.label}` : ''}`} render={(row) => `${formatCount(row.people)} ziyaretçi`} /></Panel>
            <Panel title="Sepete en çok eklenen" icon={<ShoppingCart size={17} />}><TopList rows={summary.topCart} label={(row) => `${row.sku}${row.label ? ` · ${row.label}` : ''}`} render={(row) => `${formatCount(row.qty)} adet`} /></Panel>
            {source !== 'app' && summary.zeroResults.length > 0 && <Panel title="Sonuç bulunamayan aramalar" icon={<Search size={17} />}><TopList rows={summary.zeroResults} label={(row) => (row as unknown as { term: string }).term} /></Panel>}
            {source === 'all' && <Panel title="Kaynaklara göre" icon={<Globe size={17} />} className="traffic-source-panel"><div className="traffic-table-wrap"><table className="table traffic-source-table"><thead><tr><th>Kaynak</th><th>Ziyaretçi</th><th>Arama</th><th>Ürün</th><th>Sepet</th><th>Sipariş</th></tr></thead><tbody>{summary.bySource.map((row) => <tr key={row.src}><th>{sourceLabels[row.src] ?? row.src}</th><td>{formatCount(row.visitors)}</td><td>{formatCount(row.searches)}</td><td>{formatCount(row.product_views)}</td><td>{formatCount(row.cart_adds)}</td><td>{formatCount(row.orders)}</td></tr>)}</tbody></table></div></Panel>}
            <Panel title="Cihazlar" icon={<Monitor size={17} />}><ul className="traffic-devices">{mergeUnknownDevices(summary.devices).map((item) => <li key={item.device}><DeviceIcon device={item.device} /><span>{deviceLabel(item.device)}</span><b>{formatCount(item.visitors)}</b></li>)}</ul></Panel>
            {source !== 'app' && <>
              <CityPanel
                rows={summary.cities}
                selected={cityFilter}
                onSelect={(city) => { setCityFilter(cityFilter === city ? undefined : city); setCompanyFilter(undefined) }}
              />
              <CompanyPanel
                rows={summary.companies}
                selected={companyFilter}
                onJourney={(org) => setJourneyTarget({ org, ...(site ? { site } : {}) })}
                onFilter={filterCompany}
              />
              <TrafficInsights source={source} range={journeyRange} refresh={refresh} onSelectVisitor={openVisitor} />
            </>}
          </div>
          {source !== 'app' && <RecentActivity
            key={`${source}:${cityFilter ?? ''}:${companyFilter ?? ''}:${pathSiteFilter ?? ''}:${pathFilter ?? ''}`}
            site={pathSiteFilter ?? site}
            city={cityFilter}
            org={companyFilter}
            path={pathFilter}
            refresh={refresh}
            onClearCity={() => setCityFilter(undefined)}
            onClearOrg={() => setCompanyFilter(undefined)}
            onClearPath={() => { setPathFilter(undefined); setPathSiteFilter(undefined) }}
            onJourney={setJourneyTarget}
            onFilterOrg={filterCompany}
          />}
          {!counts && <p className="traffic-empty">Trafik verisi bulunamadı.</p>}
        </>}
      </>}
    {journeyTarget && <TrafficJourneyDrawer target={journeyTarget} range={journeyRange} nameForVisitor={visitorName} onClose={closeJourney} />}
  </section>
}
