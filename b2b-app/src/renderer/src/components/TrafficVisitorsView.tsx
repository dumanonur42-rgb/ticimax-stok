import type { ActivityRange, SiteActivityRow, TrafficSite, TrafficVisitorRow, TrafficVisitorSort } from '@shared/types'
import { Building2, Eye, FileText, Globe, MapPin, Monitor, PackageCheck, Pencil, Search, ShoppingCart, Smartphone, TabletSmartphone, Tag, X } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Empty, LoadError, Spinner } from '@/components/ui'
import { api } from '@/lib/api'
import { TrafficJourneyTimeline } from '@/components/TrafficJourneyTimeline'
import { displayOrganizationName, trafficReferrerLabel, trafficSiteLabels, visitorName } from '@/components/trafficDisplay'

function formatCount(value: number): string {
  return Number(value || 0).toLocaleString('tr-TR')
}

function fullDate(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(new Date(value))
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
  return `${Math.floor(days / 30)} ay önce`
}

function deviceLabel(device: string): string {
  if (device === 'mobile') return 'Mobil'
  if (device === 'tablet') return 'Tablet'
  if (device === 'desktop') return 'Masaüstü'
  return 'Bilinmiyor'
}

function DeviceIcon({ device }: { device: string }): ReactNode {
  if (device === 'mobile') return <Smartphone size={14} aria-hidden />
  if (device === 'tablet') return <TabletSmartphone size={14} aria-hidden />
  if (device === 'desktop') return <Monitor size={14} aria-hidden />
  return <Globe size={14} aria-hidden />
}

function visitorKey(row: Pick<TrafficVisitorRow, 'site' | 'visitor'>): string {
  return `${row.site}:${row.visitor}`
}

function heatBadge(score: number): ReactNode {
  const heat = score >= 15 ? 'hot' : score >= 6 ? 'warm' : 'cold'
  const label = heat === 'hot' ? 'Sıcak' : heat === 'warm' ? 'Ilık' : 'Soğuk'
  return <span className={`traffic-heat-badge traffic-heat-${heat}`}>{label}</span>
}

function returningBadge(row: TrafficVisitorRow, range: ActivityRange): ReactNode {
  const firstSeen = new Date(row.first_seen).getTime()
  const rangeStart = new Date(range.from).getTime()
  return firstSeen < rangeStart || row.days > 1
    ? <span className="traffic-return-badge">Tekrar gelen · {formatCount(row.days)} gün</span>
    : <span className="traffic-return-badge is-new">Yeni</span>
}

function visitorNameParts(row: TrafficVisitorRow): { primary: string; nickname: string; icon: ReactNode } {
  const nickname = visitorName(row.visitor)
  if (row.label) return { primary: row.label, nickname, icon: <Tag size={14} aria-hidden /> }
  if (row.org) return { primary: row.org, nickname, icon: <Building2 size={14} aria-hidden /> }
  return { primary: nickname, nickname, icon: <Globe size={14} aria-hidden /> }
}

function LiveTime({ value }: { value: string }): ReactNode {
  const elapsed = Date.now() - new Date(value).getTime()
  return elapsed >= 0 && elapsed < 5 * 60_000
    ? <span className="traffic-live-time"><i aria-hidden />Şimdi</span>
    : <span>{relativeTime(value)}</span>
}

function VisitorListItem({ row, source, range, selected, onSelect }: {
  row: TrafficVisitorRow
  source: 'all' | TrafficSite
  range: ActivityRange
  selected: boolean
  onSelect: () => void
}): ReactNode {
  const name = visitorNameParts(row)
  const nicknameSecondary = name.primary !== name.nickname
  const isOrganization = !row.label && Boolean(row.org)
  const primary = isOrganization ? displayOrganizationName(row.org) : name.primary
  return <button type="button" className={`traffic-visitor-list-item${selected ? ' selected' : ''}`} aria-pressed={selected} onClick={onSelect}>
    <span className="traffic-visitor-list-heading">
      <span className="traffic-visitor-list-name">{name.icon}<b title={isOrganization ? row.org : undefined}>{primary}</b></span>
      <span className="traffic-visitor-last"><LiveTime value={row.last_at} /></span>
    </span>
    {nicknameSecondary && <small className="traffic-visitor-nickname">{name.nickname}</small>}
    <span className="traffic-visitor-list-meta">
      <span>{row.city || 'Şehir bilinmiyor'} · <DeviceIcon device={row.device} />{deviceLabel(row.device)}</span>
      {source === 'all' && <span className="traffic-site-chip">{trafficSiteLabels[row.site]}</span>}
    </span>
    <span className="traffic-visitor-list-badges">
      {heatBadge(row.score)}
      {returningBadge(row, range)}
      <span className="traffic-referrer-chip">{trafficReferrerLabel(row.referrer)}</span>
    </span>
    <span className="traffic-visitor-list-stats" aria-label={`${formatCount(row.pages)} sayfa, ${formatCount(row.product_views)} ürün, ${formatCount(row.searches)} arama, ${formatCount(row.cart_adds)} sepet, ${formatCount(row.orders)} sipariş`}>
      <span title="Sayfa"><FileText size={13} aria-hidden />{formatCount(row.pages)}</span>
      <span title="Ürün"><Eye size={13} aria-hidden />{formatCount(row.product_views)}</span>
      <span title="Arama"><Search size={13} aria-hidden />{formatCount(row.searches)}</span>
      <span title="Sepet"><ShoppingCart size={13} aria-hidden />{formatCount(row.cart_adds)}</span>
      <span title="Sipariş"><PackageCheck size={13} aria-hidden />{formatCount(row.orders)}</span>
    </span>
  </button>
}

export function TrafficVisitorsView({ source, range, refresh, requestedVisitor, onRequestedVisitorHandled }: {
  source: 'all' | TrafficSite
  range: ActivityRange
  refresh: number
  requestedVisitor: TrafficVisitorRow | null
  onRequestedVisitorHandled: () => void
}): ReactNode {
  const [sort, setSort] = useState<TrafficVisitorSort>('recent')
  const [hideSingle, setHideSingle] = useState(true)
  const [searchValue, setSearchValue] = useState('')
  const [search, setSearch] = useState('')
  const [pageCount, setPageCount] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [rows, setRows] = useState<TrafficVisitorRow[]>([])
  const [requestedRow, setRequestedRow] = useState<TrafficVisitorRow | null>(null)
  const [selectedKey, setSelectedKey] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [journeyRows, setJourneyRows] = useState<SiteActivityRow[]>([])
  const [journeyTruncated, setJourneyTruncated] = useState(false)
  const [journeyLoading, setJourneyLoading] = useState(false)
  const [journeyError, setJourneyError] = useState('')
  const [journeyRetry, setJourneyRetry] = useState(0)
  const [editingLabel, setEditingLabel] = useState(false)
  const [labelInput, setLabelInput] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [savingLabel, setSavingLabel] = useState(false)
  const [labelError, setLabelError] = useState('')
  const [labelSaved, setLabelSaved] = useState(false)
  const [labelVersion, setLabelVersion] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchValue.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [searchValue])

  useEffect(() => {
    setPageCount(1)
    setRows([])
    setHasMore(false)
    setSelectedKey('')
    setRequestedRow(null)
  }, [source, range.from, range.to, sort, search])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    const offsets = Array.from({ length: pageCount }, (_, index) => index * 100)
    Promise.all(offsets.map((offset) => api('traffic:visitors', {
      source,
      ...range,
      sort,
      ...(search ? { search } : {}),
      offset
    }))).then((pages) => {
      if (cancelled) return
      const loadedRows = pages.flatMap((page) => page.rows)
      setRows(loadedRows)
      setHasMore(pages.at(-1)?.hasMore ?? false)
      setLoading(false)
    }).catch((caught: Error) => {
      if (!cancelled) {
        setError(caught.message || 'Ziyaretçiler alınamadı.')
        setLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [source, range.from, range.to, sort, search, pageCount, refresh, retry, labelVersion])

  useEffect(() => {
    if (!requestedVisitor) return
    setRequestedRow(requestedVisitor)
    setSelectedKey(visitorKey(requestedVisitor))
    onRequestedVisitorHandled()
  }, [requestedVisitor?.site, requestedVisitor?.visitor, onRequestedVisitorHandled])

  const rowsWithRequest = useMemo(() => {
    if (!requestedRow || rows.some((row) => visitorKey(row) === visitorKey(requestedRow))) return rows
    return [requestedRow, ...rows]
  }, [rows, requestedRow])

  const visibleRows = useMemo(() => {
    const filtered = hideSingle ? rowsWithRequest.filter((row) => row.events > 2 || row.cart_adds > 0) : rowsWithRequest
    if (requestedRow && selectedKey === visitorKey(requestedRow) && !filtered.some((row) => visitorKey(row) === visitorKey(requestedRow))) {
      return [requestedRow, ...filtered]
    }
    return filtered
  }, [hideSingle, rowsWithRequest, requestedRow, selectedKey])

  useEffect(() => {
    if (!visibleRows.length) {
      setSelectedKey('')
      return
    }
    if (selectedKey && visibleRows.some((row) => visitorKey(row) === selectedKey)) return
    setSelectedKey(visitorKey(visibleRows[0]))
  }, [visibleRows, selectedKey])

  const selected = visibleRows.find((row) => visitorKey(row) === selectedKey) ?? null

  useEffect(() => {
    if (!selected) {
      setJourneyRows([])
      setJourneyLoading(false)
      return
    }
    let cancelled = false
    setJourneyRows([])
    setJourneyLoading(true)
    setJourneyTruncated(false)
    setJourneyError('')
    api('traffic:journey', { ...range, site: selected.site, visitor: selected.visitor })
      .then((result) => {
        if (cancelled) return
        setJourneyRows(result.rows)
        setJourneyTruncated(result.truncated)
        setJourneyLoading(false)
      })
      .catch((caught: Error) => {
        if (!cancelled) {
          setJourneyError(caught.message || 'Ziyaretçi yolculuğu alınamadı.')
          setJourneyLoading(false)
        }
      })
    return () => { cancelled = true }
  }, [selected?.site, selected?.visitor, range.from, range.to, journeyRetry])

  useEffect(() => {
    if (!selected) return
    setLabelInput(selected.label)
    setNoteInput(selected.note)
    setEditingLabel(false)
    setLabelError('')
    setLabelSaved(false)
  }, [selected?.site, selected?.visitor])

  const journeyStats = useMemo(() => ({
    pages: journeyRows.filter((row) => row.kind === 'visit' || row.kind === 'page').length,
    products: journeyRows.filter((row) => row.kind === 'product_view').length,
    searches: journeyRows.filter((row) => row.kind === 'search').length,
    carts: journeyRows.filter((row) => row.kind === 'cart_add').length,
    orders: journeyRows.filter((row) => row.kind === 'order').length
  }), [journeyRows])

  async function saveLabel(): Promise<void> {
    if (!selected) return
    setSavingLabel(true)
    setLabelError('')
    setLabelSaved(false)
    try {
      const label = labelInput.trim()
      const note = noteInput.trim()
      await api('traffic:label', { site: selected.site, visitor: selected.visitor, label, note })
      const updateRow = (row: TrafficVisitorRow): TrafficVisitorRow => visitorKey(row) === visitorKey(selected) ? { ...row, label, note } : row
      setRows((current) => current.map(updateRow))
      setRequestedRow((current) => current ? updateRow(current) : current)
      setLabelVersion((value) => value + 1)
      setJourneyRetry((value) => value + 1)
      setEditingLabel(false)
      setLabelSaved(true)
    } catch (caught) {
      setLabelError(caught instanceof Error ? caught.message : 'Etiket kaydedilemedi.')
    } finally {
      setSavingLabel(false)
    }
  }

  const name = selected ? visitorNameParts(selected) : null
  const firstSeen = selected?.first_seen
  const lastSeen = journeyRows.at(-1)?.at ?? selected?.last_at
  const city = selected?.city || journeyRows.find((row) => row.city)?.city || ''
  const device = selected?.device || journeyRows.find((row) => row.device)?.device || ''
  const referrer = selected?.referrer || journeyRows.find((row) => row.referrer)?.referrer || ''

  return <section className="traffic-visitors-view">
    <aside className="traffic-visitors-list card" aria-label="Ziyaretçi listesi">
      <div className="traffic-visitors-list-head">
        <label className="traffic-visitors-search">
          <Search size={16} aria-hidden />
          <input className="input" type="search" value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Firma, şehir, ürün veya arama" aria-label="Ziyaretçi ara" />
        </label>
        <label className="traffic-visitors-sort">
          <span>Sırala</span>
          <select className="select" value={sort} onChange={(event) => setSort(event.target.value as TrafficVisitorSort)}>
            <option value="recent">Son görülen</option>
            <option value="hot">Sıcak olanlar</option>
            <option value="active">En çok gezen</option>
            <option value="cart">Sepete ekleyenler</option>
            <option value="abandoned">Sepette bırakanlar</option>
          </select>
        </label>
        <label className="traffic-visitors-hide-single">
          <input type="checkbox" checked={hideSingle} onChange={(event) => setHideSingle(event.target.checked)} />
          <span>Tek sayfada çıkanları gizle</span>
        </label>
      </div>
      {error && <LoadError message={error} onRetry={() => setRetry((value) => value + 1)} />}
      {loading && !rows.length && <p className="traffic-empty" role="status"><Spinner label="Ziyaretçiler yükleniyor" /></p>}
      {!loading && !error && !visibleRows.length && <Empty title={rows.length ? 'Filtreye uygun ziyaretçi yok' : 'Ziyaretçi bulunamadı'} hint={rows.length ? 'Tek sayfalık ziyaretçileri görmek için filtreyi kapatın.' : 'Seçili dönemde web hareketi bulunamadı.'} />}
      {visibleRows.length > 0 && <div className="traffic-visitors-list-scroll">
        {visibleRows.map((row) => <VisitorListItem
          key={visitorKey(row)}
          row={row}
          source={source}
          range={range}
          selected={visitorKey(row) === selectedKey}
          onSelect={() => { setRequestedRow(null); setSelectedKey(visitorKey(row)) }}
        />)}
      </div>}
      {hasMore && <button type="button" className="btn sm traffic-visitors-load-more" disabled={loading} onClick={() => setPageCount((value) => value + 1)}>{loading ? 'Yükleniyor…' : 'Daha fazla yükle'}</button>}
    </aside>

    <section className="traffic-visitor-detail card" aria-label="Ziyaretçi yolculuğu">
      {!selected ? <Empty title="Ziyaretçi seçin" hint="Soldaki listeden bir ziyaretçi seçerek yolculuğunu görüntüleyin." /> : <>
        <header className="traffic-visitor-detail-header">
          <div className="traffic-visitor-detail-title">
            <span className="traffic-visitor-detail-name">{name?.icon}{name?.primary}</span>
            {name && name.primary !== name.nickname && <small className="traffic-visitor-nickname">{name.nickname}</small>}
            {selected.note && <p className="traffic-visitor-note">{selected.note}</p>}
            <div className="traffic-visitor-detail-meta">
              {source === 'all' && <span className="traffic-site-chip">{trafficSiteLabels[selected.site]}</span>}
              {city && <span><MapPin size={14} aria-hidden />{city}</span>}
              <span><DeviceIcon device={device} />{deviceLabel(device)}</span>
              <span className="traffic-referrer-chip">{trafficReferrerLabel(referrer)}</span>
            </div>
          </div>
          <button type="button" className="btn sm" onClick={() => { setEditingLabel((value) => !value); setLabelInput(selected.label); setNoteInput(selected.note); setLabelError(''); setLabelSaved(false) }}>
            <Pencil size={14} aria-hidden />{selected.label ? 'Düzenle' : 'İsim ver'}
          </button>
        </header>
        <div className="traffic-visitor-seen">
          <span><b>İlk görülme</b>{firstSeen ? fullDate(firstSeen) : '—'}</span>
          <span><b>Son görülme</b>{lastSeen ? fullDate(lastSeen) : '—'}</span>
          {heatBadge(selected.score)}
          {returningBadge(selected, range)}
        </div>
        {editingLabel && <form className="traffic-visitor-label-form" onSubmit={(event) => { event.preventDefault(); void saveLabel() }}>
          <div className="traffic-visitor-label-fields">
            <label>İsim <input className="input" value={labelInput} maxLength={80} onChange={(event) => setLabelInput(event.target.value)} placeholder="Ziyaretçi adı" /></label>
            <label>Not <textarea className="input" value={noteInput} maxLength={500} onChange={(event) => setNoteInput(event.target.value)} placeholder="Bu ziyaretçiyle ilgili iç not" rows={2} /></label>
          </div>
          {labelError && <p className="traffic-visitor-label-error" role="alert">{labelError}</p>}
          <div className="traffic-visitor-label-actions">
            <span>{labelInput.length}/80 · {noteInput.length}/500</span>
            <button className="btn sm" type="button" onClick={() => setEditingLabel(false)} disabled={savingLabel}><X size={14} aria-hidden />Vazgeç</button>
            <button className="btn sm primary" type="submit" disabled={savingLabel}>{savingLabel ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </div>
        </form>}
        {labelSaved && <p className="traffic-visitor-label-saved" role="status">İsim ve not kaydedildi.</p>}
        <div className="traffic-journey-kpis traffic-visitor-detail-kpis">
          <span><Globe size={15} /> Sayfa <b>{formatCount(journeyStats.pages)}</b></span>
          <span><Eye size={15} /> Ürün <b>{formatCount(journeyStats.products)}</b></span>
          <span><Search size={15} /> Arama <b>{formatCount(journeyStats.searches)}</b></span>
          <span><ShoppingCart size={15} /> Sepet <b>{formatCount(journeyStats.carts)}</b></span>
          <span><PackageCheck size={15} /> Sipariş <b>{formatCount(journeyStats.orders)}</b></span>
        </div>
        {journeyLoading && <p className="traffic-empty" role="status"><Spinner label="Yolculuk yükleniyor" /></p>}
        {journeyError && <LoadError message={journeyError} onRetry={() => setJourneyRetry((value) => value + 1)} />}
        {!journeyLoading && !journeyError && !journeyRows.length && <Empty title="Bu dönemde hareket yok" hint="Ziyaretçi için seçili aralıkta kayıt bulunamadı." />}
        {!journeyLoading && !journeyError && journeyRows.length > 0 && <>
          {journeyTruncated && <p className="activity-truncated-note">Son 2.000 hareket gösteriliyor.</p>}
          <TrafficJourneyTimeline rows={journeyRows} org={false} nameForVisitor={visitorName} showDuration />
        </>}
      </>}
    </section>
  </section>
}
