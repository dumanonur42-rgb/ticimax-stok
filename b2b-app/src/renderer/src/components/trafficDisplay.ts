import type { TrafficSite } from '@shared/types'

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
