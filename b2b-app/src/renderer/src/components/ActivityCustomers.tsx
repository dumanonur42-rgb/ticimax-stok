import type { ActivityPerson, ActivityProfile, ActivityRange } from '@shared/types'
import { Eye, PackageCheck, Search, ShoppingCart } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Empty, LoadError, Spinner } from '@/components/ui'
import { api } from '@/lib/api'
import { num } from '@/lib/format'
import { ActivityProfileView } from '@/components/ActivityProfileView'
import { ActivityAvatar, ActivityPlatformChip, personSecondaryDetails } from '@/components/ActivityPrimitives'

type Sort = 'recent' | 'active' | 'cart'

function relativeActivity(value: string): { label: string; now: boolean } {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime())
  if (elapsed < 5 * 60_000) return { label: 'Şimdi', now: true }
  const minutes = Math.floor(elapsed / 60_000)
  if (minutes < 60) return { label: `${minutes} dk önce`, now: false }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { label: `${hours} sa önce`, now: false }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const yesterday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date(new Date(`${today}T00:00:00+03:00`).getTime() - 86_400_000))
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))
  const time = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
  if (day === yesterday) return { label: `Dün ${time}`, now: false }
  return {
    label: new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value)),
    now: false
  }
}

function PersonItem({ person, selected, onSelect }: { person: ActivityPerson; selected: boolean; onSelect: () => void }): ReactNode {
  const name = person.display_name || person.username || 'Silinmiş kullanıcı'
  const details = personSecondaryDetails(name, person.company, person.username)
  const secondary = [details.company, details.username && `@${details.username}`].filter(Boolean).join(' · ')
  const relative = relativeActivity(person.lastAt)
  return <button type="button" className={`activity-person-card${selected ? ' selected' : ''}`} aria-pressed={selected} onClick={onSelect}>
    <ActivityAvatar name={name} />
    <span className="activity-person-card-main">
      <span className="activity-person-card-title"><b>{name}</b><span className={`activity-person-last${relative.now ? ' is-now' : ''}`}>{relative.now && <i aria-hidden="true" />}{relative.label}</span></span>
      {secondary && <small className="activity-person-secondary">{secondary}</small>}
      <span className="activity-person-stats">
        <span title="Arama"><Search size={13} aria-hidden />{num(person.searches)}</span>
        <span title="Ürün görüntüleme"><Eye size={13} aria-hidden />{num(person.productViews)}</span>
        <span title="Sepete ekleme"><ShoppingCart size={13} aria-hidden />{num(person.cartAdds)}</span>
        <span title="Sipariş"><PackageCheck size={13} aria-hidden />{num(person.orders)}</span>
        <span className="activity-person-platforms">{person.platforms.map((platform) => <ActivityPlatformChip key={platform} platform={platform} compact />)}</span>
      </span>
    </span>
  </button>
}

export function ActivityCustomers({ people, peopleLoading, peopleReady, peopleError, selectedUserId, onSelectUser, range, refreshKey, onRetry }: {
  people: ActivityPerson[]
  peopleLoading: boolean
  peopleReady: boolean
  peopleError: string
  selectedUserId: string
  onSelectUser: (userId: string) => void
  range: ActivityRange
  refreshKey: number
  onRetry: () => void
}): ReactNode {
  const [search, setSearch] = useState('')
  const [showPersonnel, setShowPersonnel] = useState(false)
  const [sort, setSort] = useState<Sort>('recent')
  const [profile, setProfile] = useState<ActivityProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const profileKey = useRef('')
  const visiblePeople = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('tr-TR')
    return people
      .filter((person) => showPersonnel || person.role === 'bayi')
      .filter((person) => !needle || [person.display_name, person.username, person.company].some((value) => value.toLocaleLowerCase('tr-TR').includes(needle)))
      .sort((a, b) => sort === 'active'
        ? b.events - a.events || b.lastAt.localeCompare(a.lastAt)
        : sort === 'cart'
          ? b.cartAdds - a.cartAdds || b.lastAt.localeCompare(a.lastAt)
          : b.lastAt.localeCompare(a.lastAt))
  }, [people, search, showPersonnel, sort])

  useEffect(() => {
    if (!peopleReady || !people.length) return
    const selected = people.find((person) => person.user_id === selectedUserId)
    if (selected && selected.role !== 'bayi' && !showPersonnel) {
      setShowPersonnel(true)
      return
    }
    if (!visiblePeople.some((person) => person.user_id === selectedUserId)) {
      if (visiblePeople[0]) onSelectUser(visiblePeople[0].user_id)
      else if (selectedUserId) onSelectUser('')
    }
  }, [peopleReady, people, selectedUserId, showPersonnel, visiblePeople, onSelectUser])

  useEffect(() => {
    if (!selectedUserId) {
      setProfile(null)
      setProfileLoading(false)
      setProfileError('')
      profileKey.current = ''
      return
    }
    let cancelled = false
    const key = `${selectedUserId}:${range.from}:${range.to}`
    if (profileKey.current !== key) {
      profileKey.current = key
      setProfile(null)
    }
    setProfileLoading(true)
    setProfileError('')
    api('activity:profile', { userId: selectedUserId, ...range })
      .then((value) => { if (!cancelled) setProfile(value) })
      .catch((error: Error) => { if (!cancelled) setProfileError(error.message || 'Müşteri profili alınamadı.') })
      .finally(() => { if (!cancelled) setProfileLoading(false) })
    return () => { cancelled = true }
  }, [selectedUserId, range, refreshKey])

  return <div className="activity-customers-layout">
    <aside className="card activity-people-panel" aria-label="Müşteri listesi">
      <div className="activity-people-controls">
        <label className="activity-people-search">
          <Search size={16} aria-hidden />
          <input className="input sm" type="search" placeholder="Müşteri ara" aria-label="Müşteri ara" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <div className="activity-people-options">
          <label className="activity-personnel-toggle"><input type="checkbox" checked={showPersonnel} onChange={(event) => setShowPersonnel(event.target.checked)} /> Personeli göster</label>
          <select className="select sm" aria-label="Müşterileri sırala" value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="recent">Son hareket</option>
            <option value="active">En aktif</option>
            <option value="cart">En çok sepete ekleyen</option>
          </select>
        </div>
      </div>
      <div className="activity-people-scroll">
        {peopleError ? <LoadError message={peopleError} onRetry={onRetry} /> : peopleLoading && !people.length
          ? <div className="activity-people-loading"><Spinner label="Müşteriler yükleniyor" /></div>
          : !people.length
            ? <Empty title="Hareket kaydı yok" hint="Seçili dönemde uygulama hareketi bulunamadı." />
            : !visiblePeople.length
              ? <Empty title="Eşleşen bayi yok" hint="Personeli gösterebilir veya arama filtresini temizleyebilirsiniz." />
              : <div className="activity-people-list" role="list">
                {visiblePeople.map((person) => <div role="listitem" key={person.user_id}>
                  <PersonItem person={person} selected={selectedUserId === person.user_id} onSelect={() => onSelectUser(person.user_id)} />
                </div>)}
              </div>}
      </div>
    </aside>
    <main className="activity-profile-pane">
      <ActivityProfileView profile={profile} loading={profileLoading} error={profileError} onRetry={onRetry} />
    </main>
  </div>
}
