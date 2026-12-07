import type { SiteActivityRow, TrafficSite } from '@shared/types'

export const trafficSiteLabels: Record<TrafficSite, string> = {
  yamansarulman: 'Yamansa Rulman Web',
  rulmansitesi: 'Rulman Sitesi Web',
  teknikkesici: 'Teknik Kesici Web'
}

const referrerLabels: Record<string, string> = {
  google: "Google'dan geldi",
  bing: "Bing'den geldi",
  yandex: "Yandex'ten geldi",
  instagram: "Instagram'dan geldi",
  facebook: "Facebook'tan geldi",
  youtube: "YouTube'dan geldi",
  chatgpt: "ChatGPT'den geldi",
  x: "X'ten geldi",
  linkedin: "LinkedIn'den geldi",
  whatsapp: "WhatsApp'tan geldi",
  yamansarulman: 'Yamansa Rulman Web',
  rulmansitesi: 'Rulman Sitesi Web',
  teknikkesici: 'Teknik Kesici Web'
}

export function trafficReferrerLabel(referrer: string): string {
  return referrer ? referrerLabels[referrer] ?? `${referrer} üzerinden` : 'Doğrudan / bilinmiyor'
}

const visitorAdjectives = [
  'Mavi', 'Çevik', 'Sakin', 'Parlak', 'Neşeli', 'Serin', 'Güçlü', 'Nazik', 'Dingin', 'Meraklı',
  'Hızlı', 'Yumuşak', 'Aydınlık', 'Dayanıklı', 'Uysal', 'Yalın', 'Canlı', 'Umutlu', 'Dikkatli', 'Güvenli',
  'İlkeli', 'Sağlam', 'Sevecen', 'Özenli', 'Sessiz', 'Atik', 'Doğal', 'Ferah', 'Dengeli', 'Kıvrak',
  'Mutlu', 'Renkli', 'Sade', 'Taze', 'Uyumlu', 'Verimli', 'Yaratıcı', 'Akıcı', 'Açık', 'Odaklı'
]
const visitorNouns = [
  'Kartal', 'Çınar', 'Martı', 'Deniz', 'Pınar', 'Bulut', 'Orman', 'Turna', 'Kırlangıç', 'Irmak',
  'Güneş', 'Kestane', 'Lale', 'Menekşe', 'Kumsal', 'Akarsu', 'Sedir', 'Saka', 'Ceylan', 'Kirpi',
  'Kaplumbağa', 'Yunus', 'Sincap', 'Dağ', 'Yıldız', 'Koru', 'Papatya', 'Ada', 'Mercan', 'Rüzgâr',
  'Yağmur', 'Bahar', 'Kuğu', 'Kumru', 'Balina', 'Söğüt', 'Meşe', 'Güvercin', 'Zeytin', 'Şafak'
]

export function visitorName(visitor: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < visitor.length; i += 1) {
    hash ^= visitor.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  const value = hash >>> 0
  return `${visitorAdjectives[value % visitorAdjectives.length]} ${visitorNouns[Math.floor(value / visitorAdjectives.length) % visitorNouns.length]}`
}

export function distinctProductName(name: string | null | undefined, sku: string | null | undefined): string {
  const cleanName = name?.trim() ?? ''
  const cleanSku = sku?.trim() ?? ''
  if (!cleanName) return ''
  const normalize = (value: string): string => value.replace(/\s+/g, '').toLocaleLowerCase('tr-TR')
  return normalize(cleanName) === normalize(cleanSku) ? '' : cleanName
}

export function displayOrganizationName(value: string): string {
  const clean = value.trim()
  if (!clean || clean !== clean.toLocaleUpperCase('tr-TR') || !/\p{L}/u.test(clean)) return value
  return clean.toLocaleLowerCase('tr-TR').replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_, separator: string, letter: string) =>
    `${separator}${letter.toLocaleUpperCase('tr-TR')}`)
}

export type MergedTrafficRow = SiteActivityRow & { siteEntry?: boolean }

export function mergeTrafficProductPageRows(rows: SiteActivityRow[]): MergedTrafficRow[] {
  const productsByPath = new Map<string, number[]>()
  for (const [index, row] of rows.entries()) {
    if (row.kind !== 'product_view' || !row.path) continue
    const key = `${row.visitor}\u0000${row.path}`
    const products = productsByPath.get(key) ?? []
    products.push(index)
    productsByPath.set(key, products)
  }

  const removed = new Set<number>()
  const usedProducts = new Set<number>()
  const siteEntries = new Set<number>()
  for (const [index, row] of rows.entries()) {
    if ((row.kind !== 'visit' && row.kind !== 'page') || !row.path) continue
    const candidates = productsByPath.get(`${row.visitor}\u0000${row.path}`) ?? []
    let match = -1
    let closest = 5001
    for (const candidate of candidates) {
      if (usedProducts.has(candidate)) continue
      const distance = Math.abs(new Date(rows[candidate].at).getTime() - new Date(row.at).getTime())
      if (distance <= 5000 && distance < closest) {
        match = candidate
        closest = distance
      }
    }
    if (match < 0) continue
    removed.add(index)
    usedProducts.add(match)
    if (row.kind === 'visit') siteEntries.add(match)
  }

  return rows.flatMap((row, index) => removed.has(index)
    ? []
    : [{ ...row, ...(siteEntries.has(index) ? { siteEntry: true } : {}) }])
}
