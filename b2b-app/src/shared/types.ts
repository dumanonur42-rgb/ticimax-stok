export type Currency = 'TRY' | 'USD' | 'EUR'

export interface ProductLocation {
  shelf: string
  qty: number
  box: string
}

export interface Product {
  id: number
  sku: string
  name: string
  brand: string
  category: string
  type: string
  seal: string
  d_inner: number | null
  d_outer: number | null
  width: number | null
  stock: number
  unit: string
  price: number | null
  auto_price?: number | null
  auto_price_source?: string
  auto_price_at?: string
  price_source?: string
  currency: Currency
  list_price: number | null
  card_price: number | null
  min_order: number
  shelf: string
  locations: ProductLocation[]
  /** Packaging state ("Kutulu", "Kutusuz"…). Part of the product identity together with code and brand. */
  box: string
  barcode: string
  image: string
  description: string
  equivalents: string
  active: number
  updated_at: string
}

export type ProductInput = Omit<Product, 'id' | 'updated_at'>

export interface ProductFilter {
  q?: string
  brand?: string[]
  category?: string[]
  type?: string[]
  seal?: string[]
  inStock?: boolean
  /** Facets only: return every brand instead of the top 60. */
  allBrands?: boolean
  dInner?: [number | null, number | null]
  dOuter?: [number | null, number | null]
  width?: [number | null, number | null]
  sort?: 'relevance' | 'sku' | 'name' | 'stock' | 'price' | 'updated' | 'shelf'
  sortDir?: 'asc' | 'desc'
  offset?: number
  limit?: number
  /** Admin stock screen: list passive products too. */
  includeInactive?: boolean
}

/** One line typed into the spreadsheet-style quick entry grid. */
export interface QuickEntryRow {
  shelf: string
  sku: string
  brand: string
  box: string
  stock: number
  price: number | null
  description: string
  /** What to do when the same code + brand + box already exists: add the quantity to its stock (default) or overwrite the stock. */
  existing: 'add' | 'set'
}

export interface QuickEntryResult {
  created: number
  updated: number
  errors: { key: string; message: string }[]
  /** No connection: the batch is saved on this computer and will be sent when the cloud is reachable again. */
  queued: boolean
}

/** One row of an inline/bulk edit on the stock screen; omitted fields stay unchanged. */
export interface BulkProductPatch {
  id: number
  stock?: number
  shelf?: string
  price?: number
  card_price?: number | null
  active?: boolean
}

/**
 * Products with the same designation and brand. `exact` groups also share the packaging state (certain duplicates);
 * `box` groups differ only in packaging (Kutulu / Kutusuz …) and are offered for merging as an option.
 */
export interface DuplicateGroup {
  key: string
  kind: 'exact' | 'box'
  designation: string
  brand: string
  /** Distinct packaging labels in the group (display order). */
  boxes: string[]
  items: Product[]
}

/** Fields the survivor of a merge may take over; anything omitted keeps the target's value. */
export type MergePatch = Partial<
  Pick<
    Product,
    | 'sku'
    | 'name'
    | 'brand'
    | 'category'
    | 'type'
    | 'seal'
    | 'd_inner'
    | 'd_outer'
    | 'width'
    | 'stock'
    | 'price'
    | 'card_price'
    | 'list_price'
    | 'shelf'
    | 'box'
    | 'barcode'
    | 'equivalents'
    | 'description'
  >
>

export interface MergeInput {
  targetId: number
  sourceIds: number[]
  patch: MergePatch
}

export interface ProductPage {
  items: CatalogProduct[]
  total: number
}

export interface CatalogProduct extends Product {
  others: { box: string; shelf: string; stock: number }[]
}

export interface FacetValue {
  value: string
  count: number
}

export interface Facets {
  brand: FacetValue[]
  category: FacetValue[]
  type: FacetValue[]
  seal: FacetValue[]
}

export interface Customer {
  id: number
  code: string
  name: string
  contact: string
  phone: string
  email: string
  address: string
  city: string
  tax_no: string
  tax_office: string
  discount_pct: number
  currency: Currency
  notes: string
  active: number
  created_at: string
}
export type CustomerInput = Omit<Customer, 'id' | 'created_at'>
/** Login handed to a dealer by an administrator together with their company card. */
export interface DealerLogin {
  username: string
  password: string
  display_name: string
}
/** Fields a dealer may fill in for their own company card after approval. */
export type CustomerProfile = Pick<Customer, 'name' | 'contact' | 'phone' | 'email' | 'address' | 'city' | 'tax_no' | 'tax_office'>

export type PaymentType = 'pesin' | 'kart'

export type OrderStatus = 'taslak' | 'beklemede' | 'onaylandi' | 'hazirlaniyor' | 'teslim' | 'iptal'

export interface OrderItem {
  id: number
  order_id: number
  product_id: number | null
  sku: string
  name: string
  qty: number
  unit_price: number
  discount_pct: number
  line_total: number
}

export interface Order {
  id: number
  order_no: string
  customer_id: number | null
  customer_name: string
  status: OrderStatus
  note: string
  payment: PaymentType
  currency: Currency
  subtotal: number
  discount: number
  vat_pct: number
  vat: number
  total: number
  created_by: string
  created_at: string
  updated_at: string
  items?: OrderItem[]
}

export interface OrderInput {
  customer_id: number | null
  note: string
  payment: PaymentType
  currency: Currency
  vat_pct: number
  items: { product_id: number | null; sku: string; name: string; qty: number; unit_price: number; discount_pct: number }[]
}

export type UserRole = 'admin' | 'ara' | 'bayi'

/** Extra abilities an administrator can grant to a non-admin account. */
export const PERMS = ['shelf', 'prices', 'all_orders', 'export', 'description'] as const
export type Perm = (typeof PERMS)[number]

export interface User {
  /** Supabase Auth user id (uuid). */
  id: string
  username: string
  display_name: string
  role: UserRole
  perms: Perm[]
  customer_id: number | null
  active: number
  approved: number
  created_at: string
}

export interface Session {
  user: User
  customer: Customer | null
}

export type ActivityKind = 'login' | 'search' | 'product_view' | 'cart_add' | 'order'
export type ActivityPlatform = 'windows' | 'android' | 'ios' | 'web'

export type TrafficSite = 'yamansarulman' | 'rulmansitesi' | 'teknikkesici'
export type TrafficSource = 'all' | 'app' | TrafficSite
export type SiteActivityKind = 'visit' | 'page' | 'search' | 'product_view' | 'cart_add' | 'order'
export type SiteActivityDevice = '' | 'mobile' | 'tablet' | 'desktop'
export interface SiteActivityRow {
  id: number
  at: string
  site: TrafficSite
  visitor: string
  kind: SiteActivityKind
  sku: string
  name: string
  path: string
  query: string
  results: number | null
  qty: number | null
  device: SiteActivityDevice
  city: string
  org: string
  referrer: string
  label?: string
  label_note?: string
}
export interface TrafficRecentQuery {
  site?: TrafficSite
  offset: number
  city?: string
  org?: string
  path?: string
  visitor?: string
}
export interface TrafficRecentPage {
  rows: SiteActivityRow[]
  hasMore: boolean
}
export interface TrafficSummaryQuery {
  source: TrafficSource
  from: string
  to: string
}

export interface TrafficPageRow {
  site: TrafficSite
  path: string
  title: string
  visitors: number
  views: number
  landings: number
  last_at: string
}

export type TrafficVisitorSort = 'recent' | 'hot' | 'active' | 'cart' | 'abandoned'

export interface TrafficVisitorRow {
  visitor: string
  site: TrafficSite
  org: string
  city: string
  device: SiteActivityDevice
  referrer: string
  first_at: string
  last_at: string
  first_seen: string
  days: number
  events: number
  pages: number
  product_views: number
  searches: number
  cart_adds: number
  orders: number
  score: number
  last_kind: SiteActivityKind
  last_path: string
  last_title: string
  cart_names: string[] | null
  label: string
  note: string
}

export interface TrafficVisitorQuery extends ActivityRange {
  source: 'all' | TrafficSite
  sort: TrafficVisitorSort
  search?: string
  offset?: number
}

export interface TrafficVisitorPage {
  rows: TrafficVisitorRow[]
  hasMore: boolean
}

export interface TrafficReferrerRow {
  referrer: string
  visitors: number
  visits: number
}

export interface TrafficLostProductRow {
  site: TrafficSite
  sku: string
  name: string
  visitors: number
  views: number
}

export interface ActivityRange {
  from: string
  to: string
}

export interface TrafficJourneyQuery extends ActivityRange {
  site?: TrafficSite
  visitor?: string
  org?: string
}
export interface TrafficCounts {
  visitors: number
  visits: number
  searches: number
  product_views: number
  cart_adds: number
  orders: number
}
export interface TrafficSummary {
  totals: TrafficCounts
  bySource: (TrafficCounts & { src: string })[]
  topSearches: { term: string; count: number; people: number; sources: string[] }[]
  zeroResults: { term: string; count: number; sources: string[] }[]
  topProducts: { sku: string; label: string; count: number; people: number; sources: string[] }[]
  topCart: { sku: string; label: string; count: number; qty: number; sources: string[] }[]
  daily: { day: string; visitors: number; searches: number; product_views: number; cart_adds: number; orders: number }[]
  devices: { device: string; visitors: number }[]
  cities: { city: string; visitors: number; product_views: number; searches: number }[]
  companies: { org: string; visitors: number; product_views: number; searches: number; last_at: string; sources: string[] }[]
}

export interface ActivityEvent {
  kind: ActivityKind
  product_id?: number | null
  sku?: string
  brand?: string
  query?: string
  qty?: number | null
  order_id?: number | null
  detail?: Record<string, unknown>
}

export interface ActivityPersonInfo {
  display_name: string
  username: string
  company: string
}

export interface ActivityPerson extends ActivityPersonInfo {
  user_id: string
  role: UserRole
  lastAt: string
  platforms: ActivityPlatform[]
  events: number
  searches: number
  productViews: number
  cartAdds: number
  orders: number
}

export interface ProfileProduct {
  id: number
  sku: string
  brand: string
  name: string
  stock: number
}

export interface ProfileEvent {
  id: number
  at: string
  kind: ActivityKind
  platform: ActivityPlatform
  sku: string
  brand: string
  query: string
  qty: number | null
  order_id: number | null
  order_no: string | null
  restored: boolean
  product: ProfileProduct | null
  results: number | null
}

export interface ProfileSession {
  start: string
  end: string
  platform: ActivityPlatform
  events: ProfileEvent[]
}

export interface ActivityProfile {
  person: { user_id: string; display_name: string; username: string; company: string; role: UserRole }
  firstActivity: string | null
  lastActivity: string | null
  lastLogin: string | null
  truncated: boolean
  totals: {
    sessions: number
    activeDays: number
    searches: number
    zeroSearches: number
    productViews: number
    uniqueProducts: number
    cartAdds: number
    cartQty: number
    orders: number
  }
  platforms: { platform: ActivityPlatform; events: number }[]
  sessions: ProfileSession[]
  products: {
    key: string
    product: ProfileProduct | null
    sku: string
    brand: string
    views: number
    cartAdds: number
    cartQty: number
    ordered: boolean
    lastAt: string
  }[]
  searches: { query: string; count: number; results: number | null; lastAt: string; viewedAfter: boolean }[]
  heat: number[][]
}

export interface ActivityRow extends ActivityEvent {
  id: number
  at: string
  user_id: string
  platform: ActivityPlatform
  person: ActivityPersonInfo
  product?: ProfileProduct | null
  results?: number | null
}

export interface ActivityListQuery {
  userId?: string
  kind?: ActivityKind
  hideLogin?: boolean
  platform?: ActivityPlatform
  from?: string
  to?: string
  text?: string
  offset: number
  limit: number
}

export interface ActivityPage {
  rows: ActivityRow[]
  hasMore: boolean
}

export interface StockLogRow {
  id: number
  at: string
  product_id: number | null
  sku: string
  brand: string
  box: string
  old_stock: number | null
  new_stock: number
  delta: number
  user_id: string | null
  source: string
  person: ActivityPersonInfo
}

export interface StockLogQuery {
  sku?: string
  userId?: string
  source?: string
  from?: string
  to?: string
  offset: number
  limit: number
}

export interface StockLogPage {
  rows: StockLogRow[]
  hasMore: boolean
}

export interface SyncStatus {
  online: boolean
  checked?: boolean
  lastSync: string | null
  productCount: number
  /** Catalogue writes saved on this computer that still have to reach the cloud. */
  pending: number
  /** Writes the cloud rejected (kept so the user can see and discard them). */
  failed: number
  message?: string
}

export interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'installing' | 'error'
  current: string
  version?: string
  notes?: string
  percent?: number
  message?: string
  required?: boolean
  storeBuild?: boolean
  minimumVersion?: string
  /** Time of the last completed check that found nothing newer (ms since epoch). */
  checkedAt?: number
}

/** Sales contacts shown on the dashboard (WhatsApp + direct call). */
export const SUPPORT_CONTACTS: ReadonlyArray<{ name: string; phone: string }> = [
  { name: 'Ahmet Yaman', phone: '+90 552 610 93 63' },
  { name: 'Arif Yaman', phone: '+90 533 474 87 40' }
]

export const SUPPORT_PHONE = SUPPORT_CONTACTS[0].phone

/** One photo slot on the dealer home page; `query` is the catalog search opened when it is clicked. */
export interface ShowcaseBanner {
  image: string
  /** Small heading above the title, e.g. "ARALIK KAMPANYASI". */
  label: string
  title: string
  text: string
  /** Round sticker on the large banner, e.g. "%20 İNDİRİM". */
  badge: string
  query: string
}

/** Dealer home page showcase, edited by admins (Ayarlar → Vitrin) and shared through the `settings` table. */
export interface Showcase {
  hero: ShowcaseBanner
  tiles: ShowcaseBanner[]
  /** Campaign products, in display order. */
  skus: string[]
}

export const EMPTY_BANNER: ShowcaseBanner = { image: '', label: '', title: '', text: '', badge: '', query: '' }
export const EMPTY_SHOWCASE: Showcase = { hero: EMPTY_BANNER, tiles: [EMPTY_BANNER, EMPTY_BANNER], skus: [] }

export function bannerVisible(banner: ShowcaseBanner | undefined): banner is ShowcaseBanner {
  return !!banner && !!(banner.image || banner.title)
}

export interface Settings {
  company_name: string
  company_phone: string
  company_email: string
  company_address: string
  company_web: string
  default_currency: Currency
  rate_usd: number
  rate_eur: number
  vat_pct: number
  low_stock_threshold: number
  show_prices_to_dealers: boolean
  show_auto_prices: boolean
  price_preference: 'manual' | 'auto'
  auto_disable_on_manual: boolean
  /** Açıkken raf konumu yalnızca kişiye özel yetki verilenlerde görünür; rolle gelen hak geçersizdir. */
  restrict_shelf: boolean
  /** Açıkken ürün açıklaması yalnızca kişiye özel yetki verilenlerde görünür. */
  restrict_description: boolean
  card_price_pct: number
  theme: 'system' | 'light' | 'dark' | 'contrast'
  font_scale: number
  reduce_motion: boolean
  density: 'comfortable' | 'compact'
  /** Admin devices: keep running in the tray after the window closes and show a Windows notification on new orders. */
  background_notifications: boolean
  brand_aliases: Record<string, string>
  showcase: Showcase
  min_version_android?: string
  min_version_ios?: string
  min_version_windows?: string
}

export interface DashboardStats {
  productCount: number
  inStockCount: number
  lowStockCount: number
  outOfStockCount: number
  customerCount: number
  pendingUsers: number
  openOrders: number
  ordersToday: number
  brands: FacetValue[]
  recentOrders: Order[]
  lowStock: Product[]
  lastImport: ImportLog | null
}

export interface ImportLog {
  id: number
  filename: string
  created_at: string
  inserted: number
  updated: number
  unchanged: number
  deactivated: number
  mode: string
}

export interface ImportPreview {
  filename: string
  headers: string[]
  rows: string[][]
  totalRows: number
  suggestedMapping: Partial<Record<keyof ProductInput, string>>
  suggestedCurrency: Currency | null
  priceCurrencyHints?: Record<string, Currency | null>
  token: string
}

export interface ImportOptions {
  token: string
  mapping: Partial<Record<keyof ProductInput, string>>
  mode: 'upsert' | 'replace' | 'stock_only'
  deactivateMissing: boolean
  defaultCurrency: Currency
  defaultBrand: string
  defaultCategory: string
  /** Compute the outcome and warnings without writing anything. */
  dryRun?: boolean
}

export interface ImportResult extends ImportLog {
  errors: string[]
  warnings: string[]
  dryRunSummary?: {
    products: number
    multiLocationProducts: number
    variantsWithDifferentShelves: number
    warningsByType: { boxCountMismatch: number; missingBoxState: number; similarBrands: number }
  }
}
