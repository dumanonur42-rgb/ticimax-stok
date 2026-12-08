export type Site = 'yamansarulman' | 'rulmansitesi' | 'teknikkesici'

export const HOSTS: Record<string, Site> = {
  'yamansarulman.com': 'yamansarulman',
  'www.yamansarulman.com': 'yamansarulman',
  'rulmansitesi.com': 'rulmansitesi',
  'www.rulmansitesi.com': 'rulmansitesi',
  'teknikkesici.com.tr': 'teknikkesici',
  'www.teknikkesici.com.tr': 'teknikkesici'
}

export function parseSiteOrigin(value: string, allowPath = false): { origin: string; site: Site } | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return null
    if (!allowPath && url.pathname !== '/' && url.pathname !== '') return null
    const site = HOSTS[url.hostname.toLowerCase()]
    return site ? { origin: url.origin, site } : null
  } catch {
    return null
  }
}

export function normalizeReferrerSource(value: string): string {
  const input = value.trim().slice(0, 255)
  if (!input) return ''
  try {
    const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`
    const url = new URL(candidate)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return ''
    const host = url.hostname.toLowerCase().replace(/\.$/, '')
    if (!host) return ''
    const ownSite = HOSTS[host]
    if (ownSite) return ownSite
    const matches = (domain: string): boolean => host === domain || host.endsWith(`.${domain}`)
    const matchesSearchDomain = (brand: string): boolean => host.split('.').some((part, index, parts) => {
      if (part !== brand || index === parts.length - 1) return false
      const suffix = parts.slice(index + 1).join('.')
      return /^[a-z]{2,3}$/.test(suffix) || /^(?:co|com|net|org|gov|edu|ac)\.[a-z]{2,3}$/.test(suffix)
    })
    if (matchesSearchDomain('google')) return 'google'
    if (matchesSearchDomain('bing')) return 'bing'
    if (matchesSearchDomain('yandex')) return 'yandex'
    if (matches('instagram.com')) return 'instagram'
    if (matches('facebook.com') || matches('fb.com')) return 'facebook'
    if (matches('youtube.com') || host === 'youtu.be') return 'youtube'
    if (matches('chatgpt.com') || matches('openai.com')) return 'chatgpt'
    if (host === 't.co' || matches('twitter.com') || matches('x.com')) return 'x'
    if (matches('linkedin.com')) return 'linkedin'
    if (matches('whatsapp.com') || matches('wa.me')) return 'whatsapp'
    return host.slice(0, 255)
  } catch {
    return ''
  }
}
