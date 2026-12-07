import type { ActivityPlatform } from '@shared/types'
import { Globe, Monitor, Smartphone } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { brandLogo } from '@/lib/brandLogos'

const hues = [198, 221, 251, 278, 323, 14, 43, 155]

function normalizePersonPart(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')
}

export function personSecondaryDetails(displayName: string, company: string, username: string): { company: string; username: string } {
  const nameKey = normalizePersonPart(displayName)
  const companyText = company.trim()
  const usernameText = username.trim()
  const companyKey = normalizePersonPart(companyText)
  return {
    company: companyText && companyKey !== nameKey ? companyText : '',
    username: usernameText && normalizePersonPart(usernameText) !== nameKey && normalizePersonPart(usernameText) !== companyKey ? usernameText : ''
  }
}

export function ActivityAvatar({ name, large = false }: { name: string; large?: boolean }): ReactNode {
  let hash = 0
  for (const char of name) hash = Math.imul(hash, 31) + char.charCodeAt(0)
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const initials = parts.length > 1
    ? `${parts[0].charAt(0)}${parts[1].charAt(0)}`
    : (parts[0] ?? '?').slice(0, 2)
  const style = { '--activity-avatar-hue': hues[Math.abs(hash) % hues.length] } as CSSProperties
  return <span className={`activity-avatar${large ? ' large' : ''}`} style={style} aria-hidden="true">{initials.toLocaleUpperCase('tr-TR')}</span>
}

export function ActivityPlatformIcon({ platform }: { platform: ActivityPlatform }): ReactNode {
  if (platform === 'windows') return <Monitor size={14} aria-hidden />
  if (platform === 'web') return <Globe size={14} aria-hidden />
  return <Smartphone size={14} aria-hidden />
}

export function ActivityPlatformChip({ platform, count, compact = false }: { platform: ActivityPlatform; count?: number; compact?: boolean }): ReactNode {
  const label = platform === 'windows' ? 'Windows' : platform === 'android' ? 'Android' : platform === 'ios' ? 'iPhone' : 'Web'
  return <span className={`activity-platform-chip${compact ? ' compact' : ''}`} title={label}>
    <ActivityPlatformIcon platform={platform} />
    {!compact && <span>{label}</span>}
    {count !== undefined && <b>{count}</b>}
  </span>
}

export function ActivityBrandPlate({ brand }: { brand: string }): ReactNode {
  const logo = brand ? brandLogo(brand) : null
  return <span className={`activity-brand-plate${logo ? ' has-logo' : ''}`}>
    {logo && <img src={logo.src} style={logo.size} alt={logo.named ? brand : ''} />}
    {!logo?.named && <b>{brand || 'Markasız'}</b>}
  </span>
}
