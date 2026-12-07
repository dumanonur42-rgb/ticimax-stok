import type { TrafficSite } from './types'

export type PageCategory = 'home' | 'info' | 'category' | 'brand' | 'product' | 'search' | 'cart' | 'account' | 'contact' | 'blog'

export const pageCategoryLabels: Record<PageCategory, string> = {
  home: 'Ana sayfa',
  info: 'Bilgi sayfası',
  category: 'Kategori',
  brand: 'Marka',
  product: 'Ürün sayfası',
  search: 'Arama',
  cart: 'Sepet / sipariş',
  account: 'Hesap',
  contact: 'İletişim / kurumsal',
  blog: 'Blog'
}

const startsWithPath = (path: string, prefixes: string[]): boolean =>
  prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))

export function pageCategory(site: TrafficSite, rawPath: string): PageCategory {
  const path = (rawPath.split(/[?#]/, 1)[0] || '/').toLocaleLowerCase('tr-TR').replace(/\/+$/, '') || '/'
  if (path === '/') return 'home'

  if (site === 'teknikkesici' || site === 'rulmansitesi') {
    if (startsWithPath(path, ['/urun-kategori', '/kategori'])) return 'category'
    if (startsWithPath(path, ['/marka'])) return 'brand'
    if (path.startsWith('/urun/') || path.startsWith('/product/')) return 'product'
    if (startsWithPath(path, ['/sepet', '/alisverissepeti', '/odeme', '/siparis', '/checkout'])) return 'cart'
    if (startsWithPath(path, ['/hesabim', '/my-account'])) return 'account'
    if (startsWithPath(path, ['/bize-ulasin', '/iletisim', '/hakkimizda'])) return 'contact'
    if (startsWithPath(path, ['/blog'])) return 'blog'
    return 'info'
  }

  if (startsWithPath(path, ['/arama'])) return 'search'
  if (startsWithPath(path, ['/checkout', '/sepet'])) return 'cart'
  if (startsWithPath(path, ['/hesabim', '/uyegiris'])) return 'account'
  if (startsWithPath(path, ['/iletisim', '/hakkimizda'])) return 'contact'
  if (startsWithPath(path, ['/blog'])) return 'blog'
  if (startsWithPath(path, ['/bayi-uygulamasi', '/rulman-kataloglari', '/rulman-olculeri-arama'])) return 'info'
  return 'category'
}

function sentenceCaseSlug(path: string): string {
  let slug = path.split(/[?#]/, 1)[0].replace(/\/+$/, '').split('/').at(-1) ?? ''
  try {
    slug = decodeURIComponent(slug)
  } catch {
    // Keep the original slug when it contains invalid encoding.
  }
  const sentence = slug.replace(/-/g, ' ').trim().toLocaleLowerCase('tr-TR')
  return sentence ? `${sentence.charAt(0).toLocaleUpperCase('tr-TR')}${sentence.slice(1)}` : 'Ana sayfa'
}

export function pageTitle(title: string, path: string): string {
  const cleanTitle = title.trim()
  const suffixIndex = Math.max(cleanTitle.lastIndexOf(' – '), cleanTitle.lastIndexOf(' - '), cleanTitle.lastIndexOf(' | '))
  if (suffixIndex >= 0) {
    const withoutSuffix = cleanTitle.slice(0, suffixIndex).trim()
    return withoutSuffix || sentenceCaseSlug(path)
  }
  return cleanTitle || sentenceCaseSlug(path)
}

export function pageEventDescription(site: TrafficSite, path: string, kind: 'visit' | 'page', title = ''): string {
  const category = pageCategory(site, path)
  if (category === 'home') return kind === 'visit' ? 'Ana sayfaya girdi' : 'Ana sayfaya döndü'
  if (category === 'product') return 'Ürün sayfasına girdi'
  return `“${pageTitle(title, path)}” sayfasına ${kind === 'visit' ? 'girdi' : 'geçti'}`
}
