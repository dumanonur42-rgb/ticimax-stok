import type { ActivityKind, ActivityProfile, ProfileEvent, ProfileProduct, ProfileSession, Product } from '@shared/types'
import { CalendarDays, Check, Clock3, Eye, LogIn, PackageCheck, Search, ShoppingCart } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { hasPerm } from '@shared/perms'
import { LoadError, Empty, Spinner } from '@/components/ui'
import { ProductDrawer } from '@/components/ProductDrawer'
import { StockPill } from '@/components/StockPill'
import { api } from '@/lib/api'
import { num } from '@/lib/format'
import { useApp } from '@/store/app'
import { ActivityAvatar, ActivityBrandPlate, ActivityPlatformChip, personSecondaryDetails } from './ActivityPrimitives'
import { distinctProductName } from './trafficDisplay'

type ProfileTab = 'timeline' | 'products' | 'searches'
type ProductFilter = 'all' | 'viewed' | 'cart'
type SearchFilter = 'all' | 'zero'

const kindIcons: Record<ActivityKind, typeof Search> = {
  login: LogIn,
  search: Search,
  product_view: Eye,
  cart_add: ShoppingCart,
  order: PackageCheck
}

const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const shortDays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

function count(value: number): string {
  return num(value)
}

function time(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
}

function dateKey(value: string | number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))
}

function dateLabel(value: string): string {
  const today = dateKey(Date.now())
  const yesterday = dateKey(new Date(`${today}T00:00:00+03:00`).getTime() - 86_400_000)
  const key = dateKey(value)
  if (key === today) return 'Bugün'
  if (key === yesterday) return 'Dün'
  const year = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(new Date(value))
  const thisYear = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(new Date())
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(year !== thisYear ? { year: 'numeric' as const } : {})
  }).format(new Date(value))
}

function duration(start: string, end: string): string {
  const minutes = Math.max(0, Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 60_000))
  if (minutes < 60) return `${minutes} dk`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return remainder ? `${hours} sa ${remainder} dk` : `${hours} sa`
}

function roleLabel(role: ActivityProfile['person']['role']): string {
  return role === 'bayi' ? 'Bayi' : role === 'ara' ? 'Personel' : 'Yönetici'
}

function shortDate(value: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
}

function SessionCard({ session, onProduct, threshold }: {
  session: ProfileSession
  onProduct: (product: ProfileProduct) => void
  threshold: number
}): ReactNode {
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? session.events : session.events.slice(0, 15)
  const counts = {
    search: session.events.filter((event) => event.kind === 'search').length,
    viewed: session.events.filter((event) => event.kind === 'product_view').length,
    cart: session.events.filter((event) => event.kind === 'cart_add').length,
    orders: session.events.filter((event) => event.kind === 'order').length
  }
  return <article className="card activity-session-card">
    <header className="activity-session-head">
      <div>
        <b>{dateLabel(session.start)}</b>
        <span>{time(session.start)} – {time(session.end)} · {duration(session.start, session.end)}</span>
      </div>
      <div className="activity-session-meta">
        <ActivityPlatformChip platform={session.platform} />
        <span>{counts.search} arama · {counts.viewed} ürün · {counts.cart} sepet · {counts.orders} sipariş</span>
      </div>
    </header>
    <ol className="activity-timeline">
      {shown.map((event) => <TimelineEvent key={event.id} event={event} onProduct={onProduct} threshold={threshold} />)}
    </ol>
    {session.events.length > 15 && <button className="btn ghost sm activity-session-more" type="button" onClick={() => setExpanded((value) => !value)}>
      {expanded ? 'Daha az göster' : `${count(session.events.length - 15)} hareket daha göster`}
    </button>}
  </article>
}

function TimelineEvent({ event, onProduct, threshold }: {
  event: ProfileEvent
  onProduct: (product: ProfileProduct) => void
  threshold: number
}): ReactNode {
  const Icon = kindIcons[event.kind]
  const product = event.product
  const sku = product?.sku || event.sku
  const productName = distinctProductName(product?.name, sku)
  const brand = product?.brand || event.brand
  let content: ReactNode
  if (event.kind === 'search') {
    content = <div className="activity-event-copy">
      <span>“{event.query || 'Boş arama'}” aradı</span>
      {event.results === 0
        ? <span className="activity-result-pill danger">Katalogda yok</span>
        : event.results === null
          ? <span className="activity-result-pill muted">Sonuç bilgisi yok</span>
          : <span className="activity-result-pill">{count(event.results)} sonuç</span>}
    </div>
  } else if (event.kind === 'product_view' || event.kind === 'cart_add') {
    const details = <span className="activity-event-product-copy">
      <b>{sku || 'Ürün kodu yok'}</b>
      {productName && <small>{productName}</small>}
      {brand && <small>{brand}</small>}
    </span>
    const productRow = product
      ? <button type="button" className="activity-event-product" onClick={() => onProduct(product)}>{details}<StockPill stock={product.stock} threshold={threshold} /></button>
      : <span className="activity-event-product is-unavailable">{details}</span>
    content = <div className="activity-event-copy">
      <span>{event.kind === 'product_view' ? 'Ürüne baktı' : 'Sepete ekledi'}</span>
      {event.kind === 'cart_add' && <span className="activity-qty-pill">+{count(event.qty ?? 1)} adet</span>}
      <div className="activity-event-product-line"><ActivityBrandPlate brand={brand} />{productRow}</div>
    </div>
  } else if (event.kind === 'order') {
    const orderNo = event.order_no || (event.order_id ? `#${event.order_id}` : '')
    content = <span className="activity-event-copy activity-event-order"><b>Sipariş verdi{orderNo ? ` · ${orderNo}` : ''}</b></span>
  } else {
    content = <span className="activity-event-copy activity-event-login">{event.restored ? 'Uygulamayı açtı' : 'Giriş yaptı'}</span>
  }
  return <li className={`activity-timeline-entry activity-event-${event.kind}`}>
    <time>{time(event.at)}</time>
    <span className={`activity-timeline-dot activity-kind-${event.kind}`} aria-hidden="true"><Icon size={13} /></span>
    <div className="activity-timeline-content">{content}</div>
  </li>
}

function Heatmap({ heat }: { heat: number[][] }): ReactNode {
  const maximum = Math.max(1, ...heat.flat())
  const hours = ['00', '06', '12', '18']
  return <section className="card activity-insight-card">
    <h3><Clock3 size={17} aria-hidden /> Ne zaman aktif?</h3>
    <div className="activity-heatmap">
      <div className="activity-heatmap-hours"><span />{Array.from({ length: 24 }, (_, hour) => <span key={hour}>{hours.includes(String(hour).padStart(2, '0')) ? hour : ''}</span>)}</div>
      {heat.map((row, day) => <div className="activity-heatmap-row" key={day}>
        <span>{shortDays[day]}</span>
        {row.map((value, hour) => {
          const level = value ? Math.max(0.12, value / maximum) : 0
          const label = `${days[day]} ${String(hour).padStart(2, '0')}:00 · ${count(value)} hareket`
          return <span
            className="activity-heat-cell"
            key={hour}
            title={label}
            aria-label={label}
            style={{ '--activity-heat': level } as CSSProperties}
          />
        })}
      </div>)}
    </div>
  </section>
}

function Funnel({ profile }: { profile: ActivityProfile }): ReactNode {
  const steps = [
    { label: 'Arama', value: profile.totals.searches },
    { label: 'Ürüne baktı', value: profile.totals.productViews },
    { label: 'Sepete ekledi', value: profile.totals.cartAdds },
    { label: 'Sipariş', value: profile.totals.orders }
  ]
  const maximum = Math.max(1, ...steps.map((step) => step.value))
  return <section className="card activity-insight-card">
    <h3><ShoppingCart size={17} aria-hidden /> Satın alma hunisi</h3>
    <div className="activity-funnel">
      {steps.map((step, index) => {
        const previous = steps[index - 1]?.value ?? 0
        const percent = index === 0 ? null : previous > 0 ? Math.round(step.value / previous * 100) : null
        return <div className="activity-funnel-step" key={step.label}>
          <div><span>{step.label}</span><b>{count(step.value)}</b></div>
          <span className="activity-funnel-track"><i style={{ width: `${step.value ? Math.max(3, step.value / maximum * 100) : 0}%` }} /></span>
          {index > 0 && previous > 0 && <small>%{percent} önceki adımdan</small>}
        </div>
      })}
    </div>
  </section>
}

function ProfileTimeline({ profile, onProduct, threshold }: {
  profile: ActivityProfile
  onProduct: (product: ProfileProduct) => void
  threshold: number
}): ReactNode {
  if (!profile.sessions.length) return <Empty title="Bu dönemde hareket yok" hint="Dönemi değiştirerek eski hareketleri inceleyebilirsiniz." />
  return <div className="activity-session-list">
    {profile.truncated && <p className="activity-truncated-note" role="status">Son 5000 hareket gösteriliyor.</p>}
    {profile.sessions.map((session) => <SessionCard key={`${session.start}-${session.platform}`} session={session} onProduct={onProduct} threshold={threshold} />)}
  </div>
}

function ProductTable({ profile, filter, onFilterChange, onProduct, threshold }: {
  profile: ActivityProfile
  filter: ProductFilter
  onFilterChange: (filter: ProductFilter) => void
  onProduct: (product: ProfileProduct) => void
  threshold: number
}): ReactNode {
  const rows = useMemo(() => profile.products.filter((row) => {
    if (filter === 'viewed') return row.views > 0 && row.cartAdds === 0
    if (filter === 'cart') return row.cartAdds > 0 && !row.ordered
    return true
  }), [filter, profile.products])
  if (!profile.products.length) return <Empty title="Görüntülenen ürün yok" hint="Bu dönemde ürün görüntüleme veya sepete ekleme kaydı bulunamadı." />
  return <>
    {filter !== 'all' && <button className="activity-filter-chip" type="button" onClick={() => onFilterChange('all')}>{filter === 'viewed' ? 'Baktı ama sepete eklemedi' : 'Sepete ekledi, sipariş yok'} ×</button>}
    <div className="activity-table-wrap">
      <table className="table activity-product-table">
        <thead><tr><th>Ürün</th><th>Bakma</th><th>Sepete (adet)</th><th>Sipariş</th><th>Stok</th><th>Son bakma</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.key}>
          <td>
            <div className="activity-product-cell">
              <ActivityBrandPlate brand={row.brand} />
              <button type="button" className="activity-product-link" disabled={!row.product} onClick={() => row.product && onProduct(row.product)}>
                <b>{row.sku || 'Ürün kodu yok'}</b>
                {distinctProductName(row.product?.name, row.sku) && <small>{distinctProductName(row.product?.name, row.sku)}</small>}
              </button>
              {row.views >= 2 && row.cartAdds === 0 && <span className="activity-opportunity-badge">Fırsat</span>}
            </div>
          </td>
          <td>{count(row.views)}</td>
          <td>{count(row.cartAdds)} <small>({count(row.cartQty)})</small></td>
          <td>{row.ordered ? <span className="activity-ordered" title="Sipariş verilmiş"><Check size={16} aria-label="Evet" /></span> : <span className="muted">—</span>}</td>
          <td>{row.product ? <StockPill stock={row.product.stock} threshold={threshold} /> : <span className="muted">—</span>}</td>
          <td>{shortDate(row.lastAt)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {!rows.length && <Empty title="Bu filtrede ürün yok" />}
  </>
}

function SearchTable({ profile, filter, onFilterChange }: {
  profile: ActivityProfile
  filter: SearchFilter
  onFilterChange: (filter: SearchFilter) => void
}): ReactNode {
  const rows = useMemo(() => profile.searches.filter((row) => filter === 'all' || row.results === 0), [filter, profile.searches])
  if (!profile.searches.length) return <Empty title="Arama kaydı yok" hint="Bu dönemde kayıtlı bir arama bulunamadı." />
  return <>
    {filter !== 'all' && <button className="activity-filter-chip" type="button" onClick={() => onFilterChange('all')}>Katalogda bulunamayanlar ×</button>}
    <div className="activity-table-wrap">
      <table className="table activity-search-table">
        <thead><tr><th>Arama</th><th>Kez</th><th>Sonuç (şimdi)</th><th>Ürüne baktı mı?</th><th>Son arama</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.query}>
          <td><b>“{row.query}”</b></td>
          <td>{count(row.count)}</td>
          <td>{row.results === 0 ? <span className="activity-zero-result">Bulunamadı</span> : row.results === null ? '—' : count(row.results)}</td>
          <td>{row.viewedAfter ? <span className="activity-positive">Evet</span> : <span className="muted">Hayır</span>}</td>
          <td>{shortDate(row.lastAt)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {!rows.length && <Empty title="Katalogda bulunamayan arama yok" />}
  </>
}

export function ActivityProfileView({ profile, loading, error, onRetry }: {
  profile: ActivityProfile | null
  loading: boolean
  error: string
  onRetry: () => void
}): ReactNode {
  const settings = useApp((state) => state.settings)
  const session = useApp((state) => state.session)
  const toast = useApp((state) => state.toast)
  const [tab, setTab] = useState<ProfileTab>('timeline')
  const [productFilter, setProductFilter] = useState<ProductFilter>('all')
  const [searchFilter, setSearchFilter] = useState<SearchFilter>('all')
  const [drawerProduct, setDrawerProduct] = useState<Product | null>(null)
  const [drawerLoading, setDrawerLoading] = useState(false)
  const threshold = settings?.low_stock_threshold ?? 0
  const showPrices = settings?.show_prices_to_dealers !== false || hasPerm(session?.user, 'prices')

  useEffect(() => {
    setTab('timeline')
    setProductFilter('all')
    setSearchFilter('all')
    setDrawerProduct(null)
  }, [profile?.person.user_id])

  async function openProduct(product: ProfileProduct): Promise<void> {
    setDrawerLoading(true)
    try {
      const full = await api('products:get', product.id)
      if (full) setDrawerProduct(full)
      else toast('Ürün yerel katalogda bulunamadı.', 'info')
    } catch (caught) {
      toast((caught as Error).message || 'Ürün açılamadı.', 'error')
    } finally {
      setDrawerLoading(false)
    }
  }

  if (loading && !profile) return <div className="activity-profile-loading"><Spinner label="Müşteri profili yükleniyor" /></div>
  if (error && !profile) return <LoadError message={error} onRetry={onRetry} />
  if (!profile) return <Empty title="Müşteri seçilmedi" hint="Soldaki listeden bir müşteri seçin." />

  const productsWithoutCart = profile.products.filter((product) => product.views > 0 && product.cartAdds === 0).length
  const cartWithoutOrder = profile.products.filter((product) => product.cartAdds > 0 && !product.ordered).length
  const personName = profile.person.display_name || profile.person.username
  const personDetails = personSecondaryDetails(personName, profile.person.company, profile.person.username)
  return <div className="activity-profile">
    {error && <LoadError message={error} onRetry={onRetry} />}
    <section className="card activity-profile-header">
      <ActivityAvatar name={profile.person.display_name || profile.person.username} large />
      <div className="activity-profile-main">
        <div className="activity-profile-name-row">
          <h2>{profile.person.display_name || profile.person.username || 'Silinmiş kullanıcı'}</h2>
          <span className={`activity-role-badge role-${profile.person.role}`}>{roleLabel(profile.person.role)}</span>
        </div>
        <p>{[personDetails.company, personDetails.username && `@${personDetails.username}`].filter(Boolean).join(' · ') || (!profile.person.company ? 'Şirket bilgisi yok' : '')}</p>
        <div className="activity-profile-platforms">
          {profile.platforms.map((item) => <ActivityPlatformChip key={item.platform} platform={item.platform} count={item.events} />)}
          {!profile.platforms.length && <span className="muted">Platform kaydı yok</span>}
        </div>
      </div>
      <div className="activity-profile-dates">
        <span><b>Son görülme</b>{profile.lastActivity ? shortDate(profile.lastActivity) : 'Kayıt yok'}</span>
        <span><b>Son giriş</b>{profile.lastLogin ? shortDate(profile.lastLogin) : 'Kayıt yok'}</span>
        <span><b>İlk hareket</b>{profile.firstActivity ? shortDate(profile.firstActivity) : 'Kayıt yok'}</span>
      </div>
    </section>

    <div className="activity-kpis">
      <article className="card activity-kpi"><span><CalendarDays size={17} /> Oturum</span><b>{count(profile.totals.sessions)}</b></article>
      <article className="card activity-kpi"><span><Search size={17} /> Arama</span><b>{count(profile.totals.searches)}</b><small className={profile.totals.zeroSearches ? 'danger-text' : ''}>{count(profile.totals.zeroSearches)} tanesi katalogda yok</small></article>
      <article className="card activity-kpi"><span><Eye size={17} /> Baktığı ürün</span><b>{count(profile.totals.uniqueProducts)}</b><small>toplam {count(profile.totals.productViews)} görüntüleme</small></article>
      <article className="card activity-kpi"><span><ShoppingCart size={17} /> Sepete ekleme</span><b>{count(profile.totals.cartAdds)}</b><small>toplam {count(profile.totals.cartQty)} adet</small></article>
      <article className="card activity-kpi"><span><PackageCheck size={17} /> Sipariş</span><b>{count(profile.totals.orders)}</b></article>
      <article className="card activity-kpi"><span><CalendarDays size={17} /> Aktif gün</span><b>{count(profile.totals.activeDays)}</b></article>
    </div>

    <div className="activity-insights-grid">
      <Funnel profile={profile} />
      <Heatmap heat={profile.heat} />
    </div>

    {(productsWithoutCart > 0 || cartWithoutOrder > 0 || profile.totals.zeroSearches > 0) && <div className="activity-insight-chips" aria-label="Müşteri içgörüleri">
      {productsWithoutCart > 0 && <button className="activity-insight-chip" type="button" onClick={() => { setTab('products'); setProductFilter('viewed') }}>
        <Eye size={14} /> Baktı ama sepete eklemedi: {count(productsWithoutCart)} ürün
      </button>}
      {cartWithoutOrder > 0 && <button className="activity-insight-chip" type="button" onClick={() => { setTab('products'); setProductFilter('cart') }}>
        <ShoppingCart size={14} /> Sepete ekledi, sipariş yok: {count(cartWithoutOrder)} ürün
      </button>}
      {profile.totals.zeroSearches > 0 && <button className="activity-insight-chip danger" type="button" onClick={() => { setTab('searches'); setSearchFilter('zero') }}>
        <Search size={14} /> Katalogda bulamadığı aramalar: {count(profile.totals.zeroSearches)}
      </button>}
    </div>}

    <div className="activity-profile-tabs" role="tablist" aria-label="Müşteri hareket ayrıntıları">
      <button className="tab" type="button" role="tab" aria-selected={tab === 'timeline'} onClick={() => setTab('timeline')}>Zaman akışı</button>
      <button className="tab" type="button" role="tab" aria-selected={tab === 'products'} onClick={() => setTab('products')}>Ürünler ({count(profile.products.length)})</button>
      <button className="tab" type="button" role="tab" aria-selected={tab === 'searches'} onClick={() => setTab('searches')}>Aramalar ({count(profile.searches.length)})</button>
      {drawerLoading && <span className="activity-drawer-loading" role="status">Ürün açılıyor…</span>}
    </div>
    <section className="activity-profile-tab-panel" role="tabpanel">
      {tab === 'timeline'
        ? <ProfileTimeline profile={profile} onProduct={(product) => void openProduct(product)} threshold={threshold} />
        : tab === 'products'
          ? <ProductTable profile={profile} filter={productFilter} onFilterChange={setProductFilter} onProduct={(product) => void openProduct(product)} threshold={threshold} />
          : <SearchTable profile={profile} filter={searchFilter} onFilterChange={setSearchFilter} />}
    </section>
    {drawerProduct && <ProductDrawer
      product={drawerProduct}
      onClose={() => setDrawerProduct(null)}
      showPrices={showPrices}
      threshold={threshold}
    />}
  </div>
}
