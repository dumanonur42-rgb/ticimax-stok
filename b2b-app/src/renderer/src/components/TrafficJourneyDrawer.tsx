import type { ActivityRange, SiteActivityRow, TrafficSite } from '@shared/types'
import { Building2, Eye, Globe, Monitor, PackageCheck, Search, ShoppingCart, Smartphone, TabletSmartphone, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Empty, LoadError, Spinner } from '@/components/ui'
import { api } from '@/lib/api'
import { TrafficJourneyTimeline, groupTrafficSessions } from './TrafficJourneyTimeline'
import { trafficReferrerLabel, trafficSiteLabels } from './trafficDisplay'

export interface TrafficJourneyTarget {
  site?: TrafficSite
  visitor?: string
  org?: string
}

function formatCount(value: number): string {
  return Number(value || 0).toLocaleString('tr-TR')
}

function fullDate(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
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

export function TrafficJourneyDrawer({ target, range, nameForVisitor, onClose }: {
  target: TrafficJourneyTarget
  range: ActivityRange
  nameForVisitor: (visitor: string) => string
  onClose: () => void
}): ReactNode {
  const [rows, setRows] = useState<SiteActivityRow[]>([])
  const [truncated, setTruncated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const drawer = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const groups = useMemo(() => groupTrafficSessions(rows), [rows])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setRows([])
    setTruncated(false)
    api('traffic:journey', { ...range, ...target })
      .then((result) => {
        if (cancelled) return
        setRows(result.rows)
        setTruncated(result.truncated)
        setLoading(false)
      })
      .catch((caught: Error) => {
        if (!cancelled) { setError(caught.message || 'Ziyaretçi yolculuğu alınamadı.'); setLoading(false) }
      })
    return () => { cancelled = true }
  }, [range, target, retry])

  useEffect(() => {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
    heading.current?.focus()
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !drawer.current) return
      const focusable = [...drawer.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])')]
        .filter((element) => element.offsetParent !== null)
      if (!focusable.length) {
        event.preventDefault()
        drawer.current.focus()
        return
      }
      const index = focusable.indexOf(document.activeElement as HTMLElement)
      if (event.shiftKey && (index <= 0)) {
        event.preventDefault()
        focusable.at(-1)?.focus()
      } else if (!event.shiftKey && (index === focusable.length - 1 || index === -1)) {
        event.preventDefault()
        focusable[0]?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (active?.isConnected) active.focus()
    }
  }, [onClose])

  const first = rows[0]
  const last = rows.at(-1)
  const pageCount = rows.filter((row) => row.kind === 'visit' || row.kind === 'page').length
  const productCount = rows.filter((row) => row.kind === 'product_view').length
  const searchCount = rows.filter((row) => row.kind === 'search').length
  const cartCount = rows.filter((row) => row.kind === 'cart_add').length
  const orderCount = rows.filter((row) => row.kind === 'order').length
  const named = [...rows].reverse().find((row) => row.label || row.org)
  const nickname = target.visitor ? nameForVisitor(target.visitor) : ''
  const note = target.visitor ? [...rows].reverse().find((row) => row.label_note)?.label_note ?? '' : ''
  const title = target.org || named?.label || named?.org || nickname || 'Ziyaretçi'
  const device = first?.device ?? ''
  const city = [...rows].reverse().find((row) => row.city)?.city ?? ''
  const referrer = rows.find((row) => row.referrer)?.referrer ?? ''

  return <>
    <div className="backdrop traffic-journey-backdrop" onClick={onClose} aria-hidden />
    <aside ref={drawer} className="drawer traffic-journey-drawer" role="dialog" aria-modal="true" aria-labelledby="traffic-journey-title" tabIndex={-1}>
      <div className="drawer-head">
        <span className="traffic-journey-heading-icon">{target.org ? <Building2 size={18} /> : <Globe size={18} />}</span>
        <div className="traffic-journey-heading">
          <h2 id="traffic-journey-title" ref={heading} tabIndex={-1}>Ziyaretçi yolculuğu</h2>
          <b>{title}</b>
          {nickname && title !== nickname && <small className="traffic-journey-visitor-secondary">{nickname}</small>}
          {note && <small className="traffic-visitor-note">{note}</small>}
        </div>
        <button className="btn ghost icon sm" type="button" onClick={onClose} aria-label="Yolculuk panelini kapat"><X size={18} aria-hidden /></button>
      </div>
      <div className="drawer-body traffic-journey-body">
        <div className="traffic-journey-subtitle">
          {target.site && <span className="traffic-site-chip">{trafficSiteLabels[target.site]}</span>}
          {city && <span>{city}</span>}
          <span className="traffic-journey-device"><DeviceIcon device={device} />{deviceLabel(device)}</span>
        </div>
        <div className="traffic-journey-meta">
          <span><b>İlk görülme</b>{first ? fullDate(first.at) : '—'}</span>
          <span><b>Son görülme</b>{last ? fullDate(last.at) : '—'}</span>
          <span><b>Oturum</b>{formatCount(groups.length)}</span>
          {(target.visitor || referrer) && <span className="traffic-journey-referrer"><b>Yönlendiren</b>{trafficReferrerLabel(referrer)}</span>}
        </div>
        <div className="traffic-journey-kpis">
          <span><Globe size={15} /> Sayfa <b>{formatCount(pageCount)}</b></span>
          <span><Eye size={15} /> Ürün <b>{formatCount(productCount)}</b></span>
          <span><Search size={15} /> Arama <b>{formatCount(searchCount)}</b></span>
          <span><ShoppingCart size={15} /> Sepet <b>{formatCount(cartCount)}</b></span>
          <span><PackageCheck size={15} /> Sipariş <b>{formatCount(orderCount)}</b></span>
        </div>
        {loading && <p className="traffic-empty" role="status"><Spinner label="Yolculuk yükleniyor" /></p>}
        {error && <LoadError message={error} onRetry={() => setRetry((value) => value + 1)} />}
        {!loading && !error && !rows.length && <Empty title="Bu dönemde hareket yok" hint="Ziyaretçi için seçili aralıkta kayıt bulunamadı." />}
        {!loading && !error && rows.length > 0 && <>
          {truncated && <p className="activity-truncated-note">Son 2.000 hareket gösteriliyor.</p>}
          <TrafficJourneyTimeline rows={rows} org={Boolean(target.org)} nameForVisitor={nameForVisitor} />
        </>}
      </div>
    </aside>
  </>
}
