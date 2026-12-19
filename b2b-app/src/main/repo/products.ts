import type {
  BulkProductPatch,
  CatalogProduct,
  DuplicateGroup,
  Facets,
  FacetValue,
  MergeInput,
  Product,
  ProductFilter,
  ProductInput,
  ProductLocation,
  ProductPage,
  QuickEntryResult,
  QuickEntryRow
} from '@shared/types'
import { cloud, must, mustVoid } from '../cloud/client'
import type { ProductInsert } from '../cloud/database.types'
import { toProduct } from '../cloud/map'
import { submit, type PatchOpRow, type QuickEntryOpRow } from '../cloud/outbox'
import { upsertLocal } from '../cloud/sync'
import { boxParts, canonBox, canonBrand, mergeBrandAliases } from '@shared/identity'
import { parseProductLocations } from '@shared/locations'
import { getDb, normalize, normalizeText, productKey } from '../db'
import { getSettings } from './settings'

const COLS = `id, sku, name, brand, category, type, seal, d_inner, d_outer, width, stock, unit, price, auto_price, auto_price_source, auto_price_at, price_source, currency,
  list_price, card_price, min_order, shelf, locations, box, barcode, image, description, equivalents, active, updated_at`

export type LocalProductRow = Omit<Product, 'locations'> & { locations: string | ProductLocation[] | null }

function mapProductRow(row: LocalProductRow): Product {
  return { ...row, locations: parseProductLocations(row.locations) }
}

export function mapProductRows(rows: LocalProductRow[]): Product[] {
  return rows.map(mapProductRow)
}

function withCatalogOthers(items: Product[]): CatalogProduct[] {
  if (!items.length) return []
  const db = getDb()
  const skuNorms = [...new Set(items.map((item) => normalize(item.sku)))]
  const variants = new Map<string, { id: number; box: string; shelf: string; stock: number }[]>()
  for (let i = 0; i < skuNorms.length; i += 500) {
    const batch = skuNorms.slice(i, i + 500)
    const rows = db.prepare(`SELECT id, sku_norm, brand_norm, box, shelf, stock FROM products WHERE active = 1 AND sku_norm IN (${batch.map(() => '?').join(',')})`)
      .all(...batch) as Array<{ id: number; sku_norm: string; brand_norm: string; box: string; shelf: string; stock: number }>
    for (const row of rows) {
      const key = `${row.sku_norm}|${row.brand_norm}`
      const list = variants.get(key) ?? []
      list.push({ id: row.id, box: row.box, shelf: row.shelf, stock: Number(row.stock) })
      variants.set(key, list)
    }
  }
  return items.map((item) => ({
    ...item,
    others: (variants.get(`${normalize(item.sku)}|${normalize(item.brand)}`) ?? [])
      .filter((variant) => variant.id !== item.id)
      .map(({ box, shelf, stock }) => ({ box, shelf, stock }))
  }))
}

function variantOrder(box: string): number {
  if (!box.trim()) return 4
  const parts = boxParts(box)
  if (!parts) return 3
  const states = new Set(parts.map((part) => normalize(part.state)))
  const kutulu = states.has('KUTULU')
  const kutusuz = states.has('KUTUSUZ')
  if (kutulu && kutusuz) return 2
  if (kutulu && states.size === 1) return 0
  if (kutusuz && states.size === 1) return 1
  return states.size > 1 ? 2 : 3
}

interface Where {
  sql: string
  params: unknown[]
  rank: string
  rankParams: unknown[]
}

function ftsQuery(q: string): string | null {
  const tokens = normalizeText(q)
    .split(' ')
    .filter((t) => t.length >= 3)
  if (tokens.length === 0) return null
  const joined = normalize(q)
  const and = tokens.map((t) => `"${t}"`).join(' AND ')
  return joined.length >= 3 && tokens.length > 1 ? `(${and}) OR "${joined}"` : and
}

function buildWhere(f: ProductFilter, exclude?: keyof ProductFilter): Where {
  const clauses: string[] = f.includeInactive ? ['1 = 1'] : ['p.active = 1']
  const params: unknown[] = []
  let rank = ''
  const rankParams: unknown[] = []

  const q = (f.q ?? '').trim()
  if (q) {
    const qn = normalize(q)
    const fts = ftsQuery(q)
    const shortTokens = normalizeText(q).split(' ').filter((token) => token.length > 0 && token.length < 3)
    const parts: string[] = []
    if (qn) {
      parts.push('p.sku_norm LIKE ?')
      params.push(`%${qn}%`)
    }
    if (fts) {
      const ftsParts = ['p.id IN (SELECT rowid FROM products_fts WHERE products_fts MATCH ?)']
      params.push(fts)
      for (const token of shortTokens) {
        ftsParts.push('(p.sku_norm LIKE ? OR p.name_norm LIKE ? OR p.brand_norm LIKE ?)')
        const like = `%${token}%`
        params.push(like, like, like)
      }
      parts.push(`(${ftsParts.join(' AND ')})`)
    } else {
      const tn = normalizeText(q)
      if (tn) {
        const nameParts = ['p.name_norm LIKE ?']
        params.push(`%${tn}%`)
        for (const token of shortTokens) {
          nameParts.push('(p.sku_norm LIKE ? OR p.name_norm LIKE ? OR p.brand_norm LIKE ?)')
          const like = `%${token}%`
          params.push(like, like, like)
        }
        parts.push(`(${nameParts.join(' AND ')})`)
      }
    }
    if (parts.length) clauses.push(`(${parts.join(' OR ')})`)
    if (qn) {
      const knownBrands = new Set(
        (getDb().prepare("SELECT DISTINCT brand_norm FROM products WHERE brand_norm <> ''").all() as { brand_norm: string }[])
          .map((row) => row.brand_norm)
      )
      const skuTokens = normalizeText(q)
        .split(' ')
        .filter((token) => token && !knownBrands.has(token))
      const skuQuery = skuTokens.join('')
      const compact = /^[A-ZÇĞİÖŞÜ]+\s+\d/i.test(q) || /^[A-ZÇĞİÖŞÜ]+\s*[-.]\s*\d/i.test(q) ? skuQuery : ''
      const rankValue = compact || skuQuery || qn
      rank = 'CASE WHEN p.sku_norm = ? THEN 0 WHEN p.sku_norm = ? THEN 1 WHEN p.sku_norm LIKE ? THEN 2 WHEN p.sku_norm LIKE ? THEN 3 ELSE 4 END'
      rankParams.push(rankValue, qn, `${rankValue}%`, `%${rankValue}%`)
    }
  }

  const inList = (col: string, key: 'brand' | 'category' | 'type' | 'seal'): void => {
    if (exclude === key) return
    const vals = f[key]
    if (vals && vals.length) {
      clauses.push(`p.${col} IN (${vals.map(() => '?').join(',')})`)
      params.push(...vals)
    }
  }
  inList('brand_base', 'brand')
  inList('category', 'category')
  inList('type', 'type')
  inList('seal', 'seal')

  if (f.inStock && exclude !== 'inStock') clauses.push('p.stock > 0')

  const range = (col: string, key: 'dInner' | 'dOuter' | 'width'): void => {
    if (exclude === key) return
    const r = f[key]
    if (!r) return
    const [min, max] = r
    if (min != null && max != null) {
      clauses.push(`p.${col} >= ?`)
      params.push(min)
      clauses.push(`p.${col} <= ?`)
      params.push(max)
    } else if (min != null || max != null) {
      clauses.push(`p.${col} = ?`)
      params.push(min != null ? min : max)
    }
  }
  range('d_inner', 'dInner')
  range('d_outer', 'dOuter')
  range('width', 'width')

  return { sql: clauses.join(' AND '), params, rank, rankParams }
}

function orderBy(f: ProductFilter, w: Where): { sql: string; params: unknown[] } {
  const dir = f.sortDir === 'desc' ? 'DESC' : 'ASC'
  switch (f.sort) {
    case 'sku':
      return { sql: `p.sku ${dir}`, params: [] }
    case 'name':
      return { sql: `p.name COLLATE NOCASE ${dir}`, params: [] }
    case 'stock':
      return { sql: `p.stock ${dir}, p.sku`, params: [] }
    case 'shelf':
      return { sql: `(p.shelf = '') ASC, p.shelf ${dir}, p.sku`, params: [] }
    case 'price':
      return { sql: `p.price ${dir}, p.sku`, params: [] }
    case 'updated':
      return { sql: `p.updated_at ${dir}, p.sku`, params: [] }
    default:
      return { sql: `${w.rank ? `${w.rank}, ` : ''}(p.stock > 0) DESC, p.sku`, params: w.rankParams }
  }
}

export function searchProducts(f: ProductFilter): ProductPage {
  const db = getDb()
  const w = buildWhere(f)
  const limit = Math.min(Math.max(f.limit ?? 100, 1), 2000)
  const offset = Math.max(f.offset ?? 0, 0)
  const total = (
    db.prepare(`SELECT COUNT(*) c FROM products p WHERE ${w.sql}`).get(...w.params) as { c: number }
  ).c
  const o = orderBy(f, w)
  const rows = db
    .prepare(`SELECT ${COLS} FROM products p WHERE ${w.sql} ORDER BY ${o.sql} LIMIT ? OFFSET ?`)
    .all(...w.params, ...o.params, limit, offset) as LocalProductRow[]
  return { items: withCatalogOthers(mapProductRows(rows)), total }
}

export function productFacets(f: ProductFilter): Facets {
  const db = getDb()
  const facet = (col: 'brand' | 'category' | 'type' | 'seal'): FacetValue[] => {
    const w = buildWhere(f, col)
    const column = col === 'brand' ? 'brand_base' : col
    return db
      .prepare(
        `SELECT p.${column} value, COUNT(*) count FROM products p WHERE ${w.sql} AND p.${column} <> ''
         GROUP BY p.${column} ORDER BY count DESC, value LIMIT ${col === 'brand' && f.allBrands ? 1000 : 60}`
      )
      .all(...w.params) as FacetValue[]
  }
  return { brand: facet('brand'), category: facet('category'), type: facet('type'), seal: facet('seal') }
}

export function getProduct(id: number): Product | null {
  const row = getDb().prepare(`SELECT ${COLS} FROM products p WHERE id = ?`).get(id) as LocalProductRow | undefined
  return row ? mapProductRow(row) : null
}

export function productVariants(id: number): Product[] {
  const product = getProduct(id)
  if (!product || !product.active) return []
  const rows = getDb().prepare(`SELECT ${COLS} FROM products p WHERE p.active = 1 AND p.sku_norm = ? AND p.brand_norm = ?`)
    .all(normalize(product.sku), normalize(product.brand)) as LocalProductRow[]
  return mapProductRows(rows).sort((a, b) => variantOrder(a.box) - variantOrder(b.box) || a.id - b.id)
}

/** Every product carrying one of the codes, whatever the brand or packaging. */
export function productsBySkus(skus: string[]): Product[] {
  if (!skus.length) return []
  const norms = skus.map(normalize)
  const rows = getDb()
    .prepare(`SELECT ${COLS} FROM products p WHERE sku_norm IN (${norms.map(() => '?').join(',')})`)
    .all(...norms) as LocalProductRow[]
  return mapProductRows(rows)
}

/** Exact identity lookup (code + brand + box), keyed by `productKey`. */
export function productsByKeys(keys: string[]): Map<string, Product> {
  if (!keys.length) return new Map()
  const rows = getDb()
    .prepare(`SELECT ${COLS} FROM products p WHERE key_norm IN (${keys.map(() => '?').join(',')})`)
    .all(...keys) as LocalProductRow[]
  return new Map(mapProductRows(rows).map((p) => [productKey(p.sku, p.brand, p.box), p]))
}

/**
 * Brand spelling to store: the catalogue's existing spelling when the same brand is already known under another
 * casing / dotted-i variant ("ına", "İNA" → "INA"), otherwise the tidied input. The most frequent spelling wins.
 */
export function resolveBrand(raw: string, spellings = brandSpellings(), aliases: unknown = getSettings().brand_aliases): string {
  const c = canonBrand(raw)
  if (!c) return ''
  const target = mergeBrandAliases(aliases)[normalize(c)] ?? c
  const canonical = canonBrand(target)
  return spellings.get(normalize(canonical)) ?? canonical
}

/** normalized brand → its preferred spelling in the catalogue and import file: most frequent, then least punctuation, shortest. */
export function brandSpellings(extra?: Map<string, number>, includeCatalogue = true): Map<string, string> {
  const counts = new Map<string, number>()
  if (includeCatalogue) {
    const rows = getDb()
      .prepare(`SELECT brand, COUNT(*) c FROM products WHERE brand <> '' AND active = 1 GROUP BY brand`)
      .all() as { brand: string; c: number }[]
    for (const r of rows) counts.set(r.brand, r.c)
  }
  extra?.forEach((count, brand) => counts.set(brand, (counts.get(brand) ?? 0) + count))
  const rows = [...counts].map(([brand, c]) => ({ brand, c }))
  const punct = (s: string): number => s.replace(/[A-Z0-9ÇĞİÖŞÜ]/g, '').length
  const turkish = (s: string): number => s.replace(/[^ÇĞİÖŞÜ]/g, '').length
  rows.sort(
    (a, b) =>
      b.c - a.c ||
      punct(a.brand) - punct(b.brand) ||
      a.brand.length - b.brand.length ||
      turkish(b.brand) - turkish(a.brand) ||
      a.brand.localeCompare(b.brand, 'tr')
  )
  const out = new Map<string, string>()
  for (const r of rows) {
    const k = normalize(r.brand)
    if (k && !out.has(k)) out.set(k, r.brand)
  }
  return out
}

/** Writes go through the outbox: applied in the cloud when online, otherwise kept locally and sent later. */
export async function saveProduct(p: Partial<Product> & ProductInput): Promise<Product> {
  const sku = p.sku.trim()
  if (!sku) throw new Error('Ürün kodu boş olamaz.')
  const brand = resolveBrand(p.brand)
  const box = canonBox(p.box)
  const row: ProductInsert = {
    ...(p.id ? { id: p.id } : {}),
    sku,
    sku_norm: normalize(sku),
    key_norm: productKey(sku, brand, box),
    name: p.name,
    name_norm: normalizeText(p.name),
    brand,
    category: p.category,
    type: p.type,
    seal: p.seal,
    d_inner: p.d_inner ?? null,
    d_outer: p.d_outer ?? null,
    width: p.width ?? null,
    stock: p.stock,
    unit: p.unit,
    price: p.price ?? 0,
    currency: p.currency,
    list_price: p.list_price ?? null,
    card_price: p.card_price ?? null,
    min_order: p.min_order,
    shelf: p.shelf,
    locations: p.locations ?? [],
    box,
    barcode: p.barcode,
    image: p.image,
    description: p.description,
    equivalents: p.equivalents,
    active: !!p.active,
    deleted: false
  }
  const clash = productsByKeys([row.key_norm]).get(row.key_norm)
  if (clash && clash.id !== p.id)
    throw new Error(`"${clash.sku}" (${clash.brand || 'markasız'}${clash.box ? `, ${clash.box}` : ''}) zaten kayıtlı. Mevcut ürünü düzenleyin veya birleştirin.`)
  const res = await submit({ kind: 'save', row })
  if (res.status === 'applied' && res.receipt.rows[0]) return toProduct(res.receipt.rows[0])
  const local = productsByKeys([row.key_norm]).get(row.key_norm)
  if (!local) throw new Error('Kayıt bulunamadı.')
  return local
}

/** Words that describe packaging/condition rather than the bearing itself; ignored when matching duplicates. */
const NOISE = new Set([
  'KUTULU', 'KUTUSUZ', 'KUTU', 'KUTULI', 'ORJINAL', 'ORIJINAL', 'ORJ', 'ORG', 'ORIGINAL', 'YENI', 'ESKI', 'SIFIR',
  'ADET', 'AD', 'ADT', 'PCS', 'PC', 'TAKIM', 'TK', 'SET', 'PAKET', 'PKT', 'RULMAN', 'BILYA', 'BILYALI', 'BEARING',
  'MUADIL', 'MUADILI', 'ITHAL', 'YERLI', 'KALITELI', 'STOK', 'STOKTA', 'VAR', 'YOK', 'INDIRIMLI', 'KAMPANYA'
])

/**
 * Designation key: the SKU with the brand word, packaging words and punctuation stripped.
 * "6002 FAG kutulu" (FAG) and "6002" (FAG) collapse to the same key → certain duplicates.
 */
function designationTokens(sku: string, brand: string, brands: Set<string>): string[] {
  const b = normalize(brand)
  return normalizeText(sku)
    .split(' ')
    .filter((t) => t && t !== b && !brands.has(t) && !NOISE.has(t))
}

export function designationKey(sku: string, brand: string, brands: Set<string>): string {
  return designationTokens(sku, brand, brands).join('')
}

/** Brand column when filled, otherwise a known brand word found inside the code ("6002 FAG" with empty brand). */
function effectiveBrand(sku: string, brand: string, brands: Set<string>): string {
  const b = normalize(brand)
  if (b) return b
  return normalizeText(sku).split(' ').find((t) => brands.has(t)) ?? ''
}

const BOX_WORDS = new Map([
  ['KUTULU', 'KUTULU'],
  ['KUTULI', 'KUTULU'],
  ['KUTUSUZ', 'KUTUSUZ']
])

/** Box column when filled, otherwise a packaging word found inside the code ("6002 FAG kutulu"). */
function effectiveBox(sku: string, box: string): string {
  const b = normalize(box)
  if (b) return BOX_WORDS.get(b) ?? b
  for (const t of normalizeText(sku).split(' ')) {
    const w = BOX_WORDS.get(t)
    if (w) return w
  }
  return ''
}

function knownBrands(): Set<string> {
  const rows = getDb().prepare(`SELECT DISTINCT brand FROM products WHERE brand <> ''`).all() as { brand: string }[]
  return new Set(rows.map((r) => normalize(r.brand)).filter((b) => b.length >= 2))
}

/**
 * Groups of products with the same designation key and brand. A group whose members also share the packaging state
 * is an `exact` duplicate; one whose members differ only in packaging (Kutulu / Kutusuz …) is a `box` group the
 * admin may choose to merge. Exact groups are listed first.
 */
export function duplicateGroups(limit = 400): DuplicateGroup[] {
  const brands = knownBrands()
  const rows = mapProductRows(getDb().prepare(`SELECT ${COLS} FROM products p WHERE p.active = 1 ORDER BY p.id`).all() as LocalProductRow[])
  const byDesignation = new Map<string, Product[]>()
  for (const p of rows) {
    const key = designationKey(p.sku, p.brand, brands)
    if (key.length < 2) continue
    const list = byDesignation.get(key)
    if (list) list.push(p)
    else byDesignation.set(key, [p])
  }
  const out: DuplicateGroup[] = []
  for (const [designation, all] of byDesignation) {
    if (all.length < 2) continue
    // A record without a brand is not a *different* brand: when the designation is known under a single brand,
    // the brandless copy is treated as that brand's duplicate; otherwise brandless records form their own group.
    const branded = new Map<string, Product[]>()
    const blank: Product[] = []
    for (const p of all) {
      const b = effectiveBrand(p.sku, p.brand, brands)
      if (!b) blank.push(p)
      else {
        const list = branded.get(b)
        if (list) list.push(p)
        else branded.set(b, [p])
      }
    }
    const groups: [string, Product[]][] = [...branded]
    if (branded.size === 1 && blank.length) groups[0][1].push(...blank)
    else if (blank.length) groups.push(['', blank])
    for (const [b, items] of groups) {
      if (items.length < 2) continue
      const boxKeys = new Set(items.map((p) => effectiveBox(p.sku, p.box)))
      const boxes = [...new Set(items.map((p) => canonBox(p.box) || canonBox(effectiveBox(p.sku, p.box))))]
      items.sort((x, y) => x.id - y.id)
      out.push({
        key: `${designation}|${b}`,
        kind: boxKeys.size > 1 ? 'box' : 'exact',
        designation,
        brand: items.find((p) => p.brand)?.brand ?? '',
        boxes,
        items
      })
    }
    if (out.length >= limit) break
  }
  const rank = (g: DuplicateGroup): number => (g.kind === 'exact' ? 0 : 1)
  return out.sort((a, b) => rank(a) - rank(b) || b.items.length - a.items.length || a.designation.localeCompare(b.designation, 'tr'))
}

/**
 * Products that look like the one being typed in the editor: the identical item (code + brand + box) first,
 * then other brands/packagings of the same code, then same designation (brand-agnostic so a missing brand still warns).
 */
export function similarProducts(sku: string, brand: string, box: string, excludeId: number | null): Product[] {
  const s = sku.trim()
  if (normalize(s).length < 3) return []
  const brands = knownBrands()
  const tokens = designationTokens(s, brand, brands)
  const key = tokens.join('')
  const exact = productsBySkus([s]).filter((p) => p.id !== excludeId)
  const anchor = tokens.reduce((a, t) => (t.length > a.length ? t : a), '')
  const rows =
    key.length < 3 ? [] : mapProductRows(getDb().prepare(`SELECT ${COLS} FROM products p WHERE p.sku_norm LIKE ? LIMIT 500`).all(`%${anchor}%`) as LocalProductRow[])
  const same = rows.filter((p) => p.id !== excludeId && designationKey(p.sku, p.brand, brands) === key)
  const seen = new Set<number>()
  const me = productKey(s, brand, box)
  const b = normalize(brand)
  const rank = (p: Product): number => (productKey(p.sku, p.brand, p.box) === me ? 0 : normalize(p.brand) === b ? 1 : 2)
  return [...exact, ...same]
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
    .sort((x, y) => rank(x) - rank(y) || x.id - y.id)
    .slice(0, 8)
}

/** Row-level edits from the stock screen (stock / shelf / prices / active) in a single round trip. */
export async function bulkUpdateProducts(rows: BulkProductPatch[]): Promise<Product[]> {
  if (!rows.length) return []
  const patches: PatchOpRow[] = rows
  const res = await submit({ kind: 'bulk_update', rows: patches })
  if (res.status === 'applied') return res.receipt.rows.map(toProduct)
  return rows.map((r) => getProduct(r.id)).filter((p): p is Product => p !== null)
}

/**
 * Spreadsheet-style quick entry: unknown items become new products, known items (same code + brand + box) get
 * the quantity added to (or their stock replaced by) the typed amount; shelf/price are updated only when typed.
 * Rows with the same identity inside one batch are folded together first.
 */
export async function quickEntry(rows: QuickEntryRow[]): Promise<QuickEntryResult> {
  const result: QuickEntryResult = { created: 0, updated: 0, errors: [], queued: false }
  const folded = new Map<string, QuickEntryRow>()
  const spellings = brandSpellings()
  for (const r of rows) {
    const sku = r.sku.trim()
    if (!sku) continue
    const key = productKey(sku, r.brand, r.box)
    const prev = folded.get(key)
    if (!prev) folded.set(key, { ...r, sku, brand: resolveBrand(r.brand, spellings), box: canonBox(r.box) })
    else {
      prev.stock += r.stock
      if (r.shelf.trim()) prev.shelf = r.shelf
      if (r.price != null) prev.price = r.price
      if (r.description.trim()) prev.description = [prev.description, r.description].filter((s) => s.trim()).join(' | ')
    }
  }
  if (!folded.size) return result
  const currency = getSettings().default_currency
  const existing = productsByKeys([...folded.keys()])
  const ops: QuickEntryOpRow[] = [...folded].map(([key, r]) => ({
    sku: r.sku,
    sku_norm: normalize(r.sku),
    key_norm: key,
    name_norm: normalizeText(r.sku),
    brand: r.brand,
    box: r.box,
    stock: r.stock,
    mode: r.existing,
    shelf: r.shelf.trim(),
    price: r.price ?? null,
    description: r.description.trim(),
    currency
  }))
  try {
    const res = await submit({ kind: 'quick_entry', rows: ops })
    if (res.status === 'applied') {
      result.created = res.receipt.created ?? 0
      result.updated = res.receipt.updated ?? 0
    } else {
      result.queued = true
      for (const key of folded.keys()) if (existing.has(key)) result.updated++
      else result.created++
    }
  } catch (e) {
    ops.forEach((o) => result.errors.push({ key: o.key_norm, message: (e as Error).message }))
  }
  return result
}

export async function deleteProducts(ids: number[]): Promise<void> {
  if (!ids.length) return
  await submit({ kind: 'delete', ids })
}

/** Cloud-side merge (order lines re-pointed, stock summed, sources soft-deleted); mirror follows. */
export async function mergeProducts(input: MergeInput): Promise<Product> {
  const sources = input.sourceIds.filter((id) => id !== input.targetId)
  if (!sources.length) throw new Error('Birleştirilecek en az bir kaynak ürün seçin.')
  const patch: Record<string, unknown> = { ...input.patch }
  if (typeof patch.sku === 'string') {
    const sku = patch.sku.trim()
    if (!sku) throw new Error('Ürün kodu boş olamaz.')
    patch.sku = sku
    patch.sku_norm = normalize(sku)
  }
  if (typeof patch.name === 'string') patch.name_norm = normalizeText(patch.name)
  const target = getProduct(input.targetId)
  if (target) {
    const sku = typeof patch.sku === 'string' ? patch.sku : target.sku
    if (typeof patch.brand === 'string') patch.brand = resolveBrand(patch.brand)
    if (typeof patch.box === 'string') patch.box = canonBox(patch.box)
    const brand = typeof patch.brand === 'string' ? patch.brand : target.brand
    const box = typeof patch.box === 'string' ? patch.box : target.box
    patch.key_norm = productKey(sku, brand, box)
  }
  const saved = must(await cloud().rpc('merge_products', { p_target: input.targetId, p_sources: sources, p_patch: patch }))
  const db = getDb()
  const del = db.prepare('DELETE FROM products WHERE id = ?')
  db.transaction(() => sources.forEach((id) => del.run(id)))()
  upsertLocal([saved])
  return toProduct(saved)
}

export async function deleteProduct(id: number): Promise<void> {
  await deleteProducts([id])
}

/** Clean start: hard-deletes every product in the shared catalogue; every installation re-pulls an empty list. */
export async function purgeAllProducts(): Promise<number> {
  const n = must(await cloud().rpc('purge_all_products'))
  getDb().exec('DELETE FROM products')
  try {
    must(await cloud().from('import_logs').insert({ filename: '', mode: 'purge', inserted: 0, updated: 0, unchanged: 0, deactivated: n }))
  } catch (error) {
    console.warn('Ürün listesi silme geçmişi kaydedilemedi.', error)
  }
  return n
}

export function allProductsForExport(f: ProductFilter): Product[] {
  const w = buildWhere(f)
  const o = orderBy(f, w)
  const rows = getDb()
    .prepare(`SELECT ${COLS} FROM products p WHERE ${w.sql} ORDER BY ${o.sql}`)
    .all(...w.params, ...o.params) as LocalProductRow[]
  return mapProductRows(rows)
}

/** Admin: ürünün fiyat kaynağı tercihini buluta ve yerele yazar. Diğer istemciler ürün senkronuyla alır. */
export async function setPriceSource(id: number, source: 'default' | 'manual' | 'auto'): Promise<void> {
  mustVoid(await cloud().from('products').update({ price_source: source }).eq('id', id))
  getDb().prepare('UPDATE products SET price_source = ? WHERE id = ?').run(source, id)
}
