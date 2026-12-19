import type { Product, Session, Settings, PaymentType } from '@shared/types'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '@/lib/api'
import { toEur } from '@/lib/format'
import { findRefreshedCartProduct } from '@shared/cart'
import { effectivePrice } from '@shared/pricing'
import { configurePermRestrictions } from '@shared/perms'

export type Page = 'dashboard' | 'catalog' | 'cart' | 'orders' | 'stock' | 'customers' | 'import' | 'settings' | 'help' | 'activity'

export interface Toast {
  id: number
  kind: 'info' | 'success' | 'error'
  text: string
}

interface AppState {
  session: Session | null
  settings: Settings | null
  page: Page
  pageParam: number | null
  /** Search text handed to the catalog by a home page banner or the welcome search box. */
  catalogQuery: string
  /** Brand filter handed to the catalog by the home page brand strip; null when nothing is pending. */
  catalogBrands: string[] | null
  toasts: Toast[]
  sidebarCollapsed: boolean
  setSession: (s: Session | null) => void
  loadSettings: () => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  go: (page: Page, param?: number | null) => void
  openCatalog: (query: string) => void
  openBrands: (brands: string[]) => void
  toast: (text: string, kind?: Toast['kind']) => void
  dismissToast: (id: number) => void
  toggleSidebar: () => void
}

let toastSeq = 0
const recentToasts = new Map<string, number>()

export const useApp = create<AppState>()((set, get) => ({
  session: null,
  settings: null,
  page: 'dashboard',
  pageParam: null,
  catalogQuery: '',
  catalogBrands: null,
  toasts: [],
  sidebarCollapsed: false,
  setSession: (session) => set({ session }),
  loadSettings: async () => {
    const settings = await api('settings:get', undefined)
    configurePermRestrictions(settings)
    set({ settings })
  },
  updateSettings: async (patch) => {
    const cur = get().settings
    if (cur) set({ settings: { ...cur, ...patch } })
    const updated = await api('settings:set', patch)
    configurePermRestrictions(updated)
    set({ settings: updated })
  },
  go: (page, param = null) => set({ page, pageParam: param }),
  openCatalog: (query) => set({ page: 'catalog', pageParam: null, catalogQuery: query.trim() }),
  openBrands: (brands) => set({ page: 'catalog', pageParam: null, catalogQuery: '', catalogBrands: brands }),
  toast: (text, kind = 'info') => {
    const key = `${kind}:${text}`
    const now = Date.now()
    if (now - (recentToasts.get(key) ?? 0) < 2500) return
    recentToasts.set(key, now)
    for (const [message, at] of recentToasts) if (now - at > 10_000) recentToasts.delete(message)
    const id = ++toastSeq
    set((s) => ({ toasts: [...s.toasts, { id, kind, text }] }))
    setTimeout(() => get().dismissToast(id), kind === 'error' ? 8000 : 4000)
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed }))
}))

export interface CartLine {
  product_id: number
  sku: string
  box: string
  name: string
  brand: string
  qty: number
  unit_price: number
  card_price: number | null
  currency: Product['currency']
  stock: number
  min_order: number
}

interface CartState {
  lines: CartLine[]
  customerId: number | null
  note: string
  payment: PaymentType
  add: (p: Product, qty?: number) => void
  setQty: (product_id: number, qty: number) => void
  remove: (product_id: number) => void
  clear: () => void
  setCustomer: (id: number | null) => void
  setNote: (n: string) => void
  setPayment: (p: PaymentType) => void
  refreshFrom: (products: Product[]) => void
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      customerId: null,
      note: '',
      payment: 'pesin',
      add: (p, qty) => {
        const step = qty ?? Math.max(1, p.min_order || 1)
        const eff = effectivePrice(p, useApp.getState().settings ?? {})
        const eurUnit = eff.price != null ? toEur(eff.price, eff.currency) ?? 0 : 0
        const eurCard = p.card_price != null ? toEur(p.card_price, p.currency) : null
        set((s) => {
          const ex = s.lines.find((l) => l.product_id === p.id)
          if (ex) return { lines: s.lines.map((l) => (l.product_id === p.id ? { ...l, box: p.box, qty: l.qty + step, unit_price: eurUnit, card_price: eurCard, currency: 'EUR' } : l)) }
          return {
            lines: [
              ...s.lines,
              {
                product_id: p.id,
                sku: p.sku,
                box: p.box,
                name: p.name,
                brand: p.brand,
                qty: step,
                unit_price: eurUnit,
                card_price: eurCard,
                currency: 'EUR',
                stock: p.stock,
                min_order: p.min_order || 1
              }
            ]
          }
        })
        void api('activity:log', { kind: 'cart_add', product_id: p.id, sku: p.sku, brand: p.brand, qty: step }).catch(() => undefined)
      },
      setQty: (product_id, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.product_id !== product_id) : s.lines.map((l) => (l.product_id === product_id ? { ...l, qty } : l))
        })),
      remove: (product_id) => set((s) => ({ lines: s.lines.filter((l) => l.product_id !== product_id) })),
      clear: () => set({ lines: [], note: '' }),
      setCustomer: (customerId) => set({ customerId }),
      setNote: (note) => set({ note }),
      setPayment: (payment) => set({ payment }),
      refreshFrom: (products) =>
        set((s) => {
          return {
            lines: s.lines.map((line) => {
              const product = findRefreshedCartProduct({ id: line.product_id, sku: line.sku, brand: line.brand, box: line.box ?? '' }, products)
              return product
                ? {
                    ...line,
                    product_id: product.id,
                    box: product.box,
                    unit_price: (() => { const e = effectivePrice(product, useApp.getState().settings ?? {}); return e.price != null ? toEur(e.price, e.currency) ?? 0 : 0 })(),
                    card_price: product.card_price != null ? toEur(product.card_price, product.currency) : null,
                    currency: 'EUR',
                    stock: product.stock,
                    name: product.name,
                    sku: product.sku
                  }
                : {
                    ...line,
                    unit_price: toEur(line.unit_price, line.currency) ?? 0,
                    card_price: line.card_price != null ? toEur(line.card_price, line.currency) : null,
                    currency: 'EUR'
                  }
            })
          }
        })
    }),
    { name: 'yamansa-cart' }
  )
)
