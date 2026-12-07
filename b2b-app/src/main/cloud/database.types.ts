/** Hand-maintained mirror of supabase/schema.sql for typed supabase-js queries. */
import type { ActivityKind, ActivityPlatform, Currency, OrderStatus, PaymentType, UserRole } from '@shared/types'
import type { ProductLocation } from '@shared/types'

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type ProductRow = {
  id: number
  sku: string
  sku_norm: string
  /** Identity: normalized code|brand|box; unique among live rows. */
  key_norm: string
  name: string
  name_norm: string
  brand: string
  category: string
  type: string
  seal: string
  d_inner: number | null
  d_outer: number | null
  width: number | null
  stock: number
  unit: string
  price: number
  auto_price?: number | null
  auto_price_source?: string | null
  auto_price_at?: string | null
  price_source?: string | null
  currency: Currency
  list_price: number | null
  card_price: number | null
  min_order: number
  shelf: string
  locations: ProductLocation[]
  box: string
  barcode: string
  image: string
  description: string
  equivalents: string
  active: boolean
  deleted: boolean
  updated_at: string
}
export type ProductInsert = Omit<ProductRow, 'id' | 'updated_at' | 'deleted'> & { id?: number; deleted?: boolean }

export type CustomerRow = {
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
  active: boolean
  created_at: string
}
export type CustomerInsert = Omit<CustomerRow, 'id' | 'created_at'> & { id?: number }

export type ProfileRow = {
  id: string
  username: string
  display_name: string
  role: UserRole
  perms: string[]
  customer_id: number | null
  active: boolean
  approved: boolean
  created_at: string
}

export type OrderRow = {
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
  created_by_id: string | null
  created_at: string
  updated_at: string
}

export type OrderItemRow = {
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

export type SettingRow = {
  key: string
  value: unknown
}

export type ImportLogRow = {
  id: number
  filename: string
  created_at: string
  inserted: number
  updated: number
  unchanged: number
  deactivated: number
  mode: string
}

export type ActivityLogRow = {
  id: number
  at: string
  user_id: string
  platform: ActivityPlatform
  kind: ActivityKind
  product_id: number | null
  sku: string
  brand: string
  query: string
  qty: number | null
  order_id: number | null
  detail: Record<string, unknown>
}

export type SiteActivitySite = 'yamansarulman' | 'rulmansitesi' | 'teknikkesici'
export type SiteActivityKind = 'visit' | 'page' | 'search' | 'product_view' | 'cart_add' | 'order'
export type SiteActivityDevice = '' | 'mobile' | 'tablet' | 'desktop'
export type SiteActivityRow = {
  id: number
  at: string
  site: SiteActivitySite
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
}
export type SiteActivityInsert = Omit<SiteActivityRow, 'id'> & { id?: number; at?: string }

export type VisitorLabelRow = {
  site: SiteActivitySite
  visitor: string
  label: string
  note: string
  updated_at: string
  updated_by: string | null
}

export type VisitorLabelInsert = Pick<VisitorLabelRow, 'site' | 'visitor'> &
  Partial<Pick<VisitorLabelRow, 'label' | 'note' | 'updated_at' | 'updated_by'>>

export type ActivityLogInsert = Pick<ActivityLogRow, 'platform' | 'kind'> &
  Partial<Pick<ActivityLogRow, 'at' | 'product_id' | 'sku' | 'brand' | 'query' | 'qty' | 'order_id' | 'detail'>>

export type StockLogRow = {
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
}

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      products: Table<ProductRow, ProductInsert>
      customers: Table<CustomerRow, CustomerInsert>
      profiles: Table<ProfileRow, ProfileRow>
      orders: Table<OrderRow>
      order_items: Table<OrderItemRow>
      settings: Table<SettingRow, SettingRow>
      import_logs: Table<ImportLogRow, Omit<ImportLogRow, 'id' | 'created_at'>>
      activity_log: Table<ActivityLogRow, ActivityLogInsert>
      stock_log: Table<StockLogRow>
      site_activity: Table<SiteActivityRow, SiteActivityInsert>
      visitor_labels: Table<VisitorLabelRow, VisitorLabelInsert>
    }
    Views: Record<string, never>
    Functions: {
      update_my_company: { Args: { p: Record<string, string> }; Returns: CustomerRow }
      adjust_stock: { Args: { p_id: number; p_delta: number }; Returns: undefined }
      create_order: {
        Args: {
          p_customer_id: number | null
          p_note: string
          p_payment: string
          p_currency: string
          p_vat_pct: number
          p_items: unknown[]
        }
        Returns: number
      }
      set_order_status: { Args: { p_id: number; p_status: string }; Returns: undefined }
      admin_set_password: { Args: { p_user: string; p_password: string }; Returns: undefined }
      admin_get_password: { Args: { p_user: string }; Returns: string | null }
      prune_logs: { Args: Record<string, never>; Returns: undefined }
      admin_delete_user: { Args: { p_user: string }; Returns: undefined }
      delete_my_account: { Args: Record<string, never>; Returns: undefined }
      deactivate_products_not_in: { Args: { p_norms: string[] }; Returns: number }
      soft_delete_all_products: { Args: Record<string, never>; Returns: undefined }
      purge_all_products: { Args: Record<string, never>; Returns: number }
      purge_products_except: { Args: { p_keep: number[] }; Returns: number }
      release_deleted_keys: { Args: { p_norms: string[] }; Returns: number }
      merge_products: { Args: { p_target: number; p_sources: number[]; p_patch: Record<string, unknown> }; Returns: ProductRow }
      bulk_update_products: { Args: { p_rows: unknown[] }; Returns: ProductRow[] }
      apply_op: { Args: { p_id: string; p_kind: string; p_payload: Record<string, unknown> }; Returns: OpReceipt }
      dashboard_orders: { Args: { p_customer: number | null }; Returns: DashboardOrdersJson }
      traffic_summary: { Args: { p_source: string; p_from: string; p_to: string }; Returns: Json }
      traffic_pages: {
        Args: { p_source: string; p_from: string; p_to: string }
        Returns: { site: SiteActivitySite; path: string; title: string; visitors: number; views: number; landings: number; last_at: string }[]
      }
      traffic_visitors: {
        Args: { p_source: string; p_from: string; p_to: string; p_sort?: string; p_search?: string; p_offset?: number }
        Returns: {
          visitor: string
          site: SiteActivitySite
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
        }[]
      }
      traffic_referrers: {
        Args: { p_source: string; p_from: string; p_to: string }
        Returns: { referrer: string; visitors: number; visits: number }[]
      }
      traffic_lost_products: {
        Args: { p_source: string; p_from: string; p_to: string }
        Returns: { site: SiteActivitySite; sku: string; name: string; visitors: number; views: number }[]
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

/** Receipt stored by `apply_op()`; `rows` are the products the op touched, for refreshing the local mirror. */
export interface OpReceipt {
  created?: number
  updated?: number
  deleted?: number
  saved?: number
  rows: ProductRow[]
}

export interface DashboardOrdersJson {
  openOrders: number
  ordersToday: number
  customerCount: number
  pendingUsers: number
  recentOrders: OrderRow[]
  lastImport: ImportLogRow | null
}
