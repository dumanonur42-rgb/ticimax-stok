import type { SiteActivityRow } from '@shared/types'
import { Eye, FileText, Globe, PackageCheck, Search, ShoppingCart } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { pageCategory, pageCategoryLabels, pageEventDescription } from '@shared/sitePages'
import { distinctProductName, mergeTrafficProductPageRows, type MergedTrafficRow } from './trafficDisplay'

function formatCount(value: number): string {
  return Number(value || 0).toLocaleString('tr-TR')
}

function time(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
}

function sessionDate(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short' }).format(new Date(value))
}

export function groupTrafficSessions(rows: MergedTrafficRow[]): MergedTrafficRow[][] {
  const groups: MergedTrafficRow[][] = []
  for (const row of rows) {
    const previous = groups.at(-1)
    const last = previous?.at(-1)
    if (!previous || !last || new Date(row.at).getTime() - new Date(last.at).getTime() > 30 * 60_000) groups.push([row])
    else previous.push(row)
  }
  return groups
}

function JourneyEvent({ row, org, nameForVisitor }: {
  row: MergedTrafficRow
  org: boolean
  nameForVisitor: (visitor: string) => string
}): ReactNode {
  let icon: ReactNode
  let content: ReactNode
  if (row.kind === 'visit' || row.kind === 'page') {
    const category = pageCategory(row.site, row.path)
    icon = row.kind === 'page' ? <FileText size={14} /> : <Globe size={14} />
    content = <>
      <span className="traffic-journey-event-title">{pageEventDescription(row.site, row.path, row.kind, row.name)}</span>
      <span className="traffic-category-chip">{pageCategoryLabels[category]}</span>
      <small className="traffic-journey-path">{row.path}</small>
    </>
  } else if (row.kind === 'product_view') {
    icon = <Eye size={14} />
    const productName = distinctProductName(row.name, row.sku)
    content = <><span className="traffic-journey-event-title">Ürüne baktı</span>{productName && <b>{productName}</b>}{row.sku && <small>{row.sku}</small>}{row.siteEntry && <span className="traffic-category-chip traffic-site-entry-pill">Siteye giriş</span>}</>
  } else if (row.kind === 'search') {
    icon = <Search size={14} />
    content = <><span className="traffic-journey-event-title">“{row.query || 'Boş arama'}” aradı</span>{row.results === 0 ? <span className="activity-result-pill danger">Sonuç bulunamadı</span> : row.results !== null ? <span className="activity-result-pill">{formatCount(row.results)} sonuç</span> : null}</>
  } else if (row.kind === 'cart_add') {
    icon = <ShoppingCart size={14} />
    const productName = distinctProductName(row.name, row.sku)
    content = <><span className="traffic-journey-event-title">Sepete ekledi</span>{productName && <b>{productName}</b>}{row.sku && <small>{row.sku}</small>}{row.qty !== null && <span className="activity-qty-pill">+{formatCount(Number(row.qty))} adet</span>}</>
  } else {
    icon = <PackageCheck size={14} />
    content = <><span className="traffic-journey-event-title">Sipariş verdi</span>{(row.name || row.sku) && <b>{row.name || row.sku}</b>}</>
  }
  const nickname = nameForVisitor(row.visitor)
  const displayName = row.label || row.org || nickname
  return <li className={`traffic-journey-event traffic-journey-${row.kind}`}>
    <time>{time(row.at)}</time>
    <span className="traffic-journey-event-icon" aria-hidden="true">{icon}</span>
    <div>
      {org && <><small className="traffic-journey-visitor">{displayName}</small>{displayName !== nickname && <small className="traffic-journey-visitor-secondary">{nickname}</small>}</>}
      {content}
    </div>
  </li>
}

function sessionDuration(rows: SiteActivityRow[]): string {
  const first = new Date(rows[0].at).getTime()
  const last = new Date(rows.at(-1)!.at).getTime()
  return `~${Math.max(1, Math.round((last - first) / 60_000))} dk`
}

export function TrafficJourneyTimeline({ rows, org, nameForVisitor, showDuration = false }: {
  rows: SiteActivityRow[]
  org: boolean
  nameForVisitor: (visitor: string) => string
  showDuration?: boolean
}): ReactNode {
  const mergedRows = useMemo(() => mergeTrafficProductPageRows(rows), [rows])
  const groups = useMemo(() => groupTrafficSessions(mergedRows), [mergedRows])
  return <div className="traffic-journey-timeline">
    {groups.map((session, index) => <section className="traffic-journey-session" key={`${session[0].id}-${index}`}>
      <header>
        <b>{sessionDate(session[0].at)} · {time(session[0].at)} – {time(session.at(-1)!.at)}</b>
        <span>{showDuration && <>{sessionDuration(session)} · </>}{formatCount(session.length)} hareket</span>
      </header>
      <ol>{session.map((row) => <JourneyEvent key={row.id} row={row} org={org} nameForVisitor={nameForVisitor} />)}</ol>
    </section>)}
  </div>
}
