import type { ActivityPerson, Currency, Customer, CustomerInput, DealerLogin, User } from '@shared/types'
import { PERM_INFO } from '@shared/perms'
import { Activity, Building2, Copy, Eye, EyeOff, KeyRound, Link2, Mail, MapPin, Pencil, Phone, Plus, Trash2, UserCheck, UserPlus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Confirm, Empty, Field, LoadError, Modal, Spinner } from '@/components/ui'
import { emptyUser, UserEditorModal, type UserForm } from '@/components/UserEditor'
import { api, onEvent } from '@/lib/api'
import { date, ROLE_LABEL } from '@/lib/format'
import { useApp } from '@/store/app'

/** `go('customers', CUSTOMERS_PENDING)` opens the dealer screen filtered to applicants awaiting approval. */
export const CUSTOMERS_PENDING = -1

type Filter = 'all' | 'pending' | 'nologin' | 'inactive'

const empty: CustomerInput = {
  code: '',
  name: '',
  contact: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  tax_no: '',
  tax_office: '',
  discount_pct: 0,
  currency: 'TRY',
  notes: '',
  active: 1
}
const emptyLogin: DealerLogin = { username: '', password: '', display_name: '' }
const dayMs = 86_400_000

const whenFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
function when(iso: string | undefined): string {
  if (!iso) return '—'
  const t = new Date(iso).getTime()
  if (!Number.isFinite(t)) return '—'
  const diff = Date.now() - t
  if (diff < 60_000) return 'şimdi'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} dk önce`
  if (diff < dayMs) return `${Math.floor(diff / 3_600_000)} sa önce`
  if (diff < 7 * dayMs) return `${Math.floor(diff / dayMs)} gün önce`
  return whenFmt.format(t)
}

const telHref = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, '')}`

export function Customers(): ReactNode {
  const { toast, session, pageParam, go } = useApp()
  const isAdmin = session?.user.role === 'admin'
  const [customers, setCustomers] = useState<Customer[] | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [people, setPeople] = useState<ActivityPerson[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>(pageParam === CUSTOMERS_PENDING ? 'pending' : 'all')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<(CustomerInput & { id?: number }) | null>(null)
  const [login, setLogin] = useState<DealerLogin>(emptyLogin)
  const [showPassword, setShowPassword] = useState(false)
  const wantsLogin = !!(login.username.trim() || login.password || login.display_name.trim())
  const [confirmDelete, setConfirmDelete] = useState<Customer | null>(null)
  const [userForm, setUserForm] = useState<UserForm | null>(null)
  const [userDelete, setUserDelete] = useState<User | null>(null)
  const [attach, setAttach] = useState<{ user: User; customerId: number | '' } | null>(null)
  const [revealed, setRevealed] = useState<Record<string, string | null>>({})
  const drawerRef = useRef<HTMLElement>(null)

  const load = (): void => {
    setLoadError('')
    Promise.all([api('customers:list', {}), api('users:list', undefined)])
      .then(([c, u]) => {
        setCustomers(c)
        setUsers(u)
      })
      .catch((e) => setLoadError((e as Error).message || 'Bayi listesi alınamadı.'))
    const to = Date.now()
    api('activity:people', { from: new Date(to - 90 * dayMs).toISOString(), to: new Date(to + dayMs).toISOString() })
      .then(setPeople)
      .catch(() => undefined)
  }
  useEffect(() => {
    load()
    window.addEventListener('online', load)
    const offs = [onEvent('customers:changed', load), onEvent('users:changed', load), onEvent('sync:changed', load)]
    return () => {
      window.removeEventListener('online', load)
      offs.forEach((off) => off())
    }
  }, [])
  useEffect(() => {
    if (pageParam === CUSTOMERS_PENDING) setFilter('pending')
  }, [pageParam])
  useEffect(() => {
    if (selectedId == null) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    requestAnimationFrame(() => drawerRef.current?.focus())
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId])

  const lastSeen = useMemo(() => new Map((people ?? []).map((p) => [p.user_id, p.lastAt])), [people])
  const pending = useMemo(() => users.filter((u) => !u.approved && u.role !== 'admin').sort((a, b) => (a.created_at < b.created_at ? 1 : -1)), [users])
  const pendingCards = useMemo(() => new Set(pending.map((u) => u.customer_id)), [pending])
  const loginsOf = (customerId: number): User[] => users.filter((u) => u.customer_id === customerId && u.approved)
  const customerById = (id: number | null): Customer | undefined => customers?.find((c) => c.id === id)
  /** Approved dealer logins whose card is gone (legacy data); listed so they can be re-attached. */
  const orphans = useMemo(() => (customers ? users.filter((u) => u.approved && u.role !== 'admin' && !customers.some((c) => c.id === u.customer_id)) : []), [users, customers])

  const rows = useMemo(() => {
    if (!customers) return []
    const needle = q.trim().toLocaleLowerCase('tr-TR')
    return customers
      .filter((c) => {
        const logins = loginsOf(c.id)
        // A card that only belongs to an applicant awaiting approval lives in the pending panel, not in the list.
        if (logins.length === 0 && pendingCards.has(c.id)) return false
        if (filter === 'nologin' && logins.length > 0) return false
        if (filter === 'inactive' && c.active) return false
        if (!needle) return true
        const hay = [c.name, c.code, c.city, c.contact, c.phone, c.email, ...logins.flatMap((u) => [u.username, u.display_name])].join(' ').toLocaleLowerCase('tr-TR')
        return hay.includes(needle)
      })
      .map((c) => ({ c, logins: loginsOf(c.id), last: loginsOf(c.id).map((u) => lastSeen.get(u.id) ?? '').sort().at(-1) || '' }))
  }, [customers, users, q, filter, pendingCards, lastSeen])
  const noLoginCount = customers ? customers.filter((c) => loginsOf(c.id).length === 0 && !pendingCards.has(c.id)).length : 0
  const inactiveCount = customers ? customers.filter((c) => !c.active).length : 0
  const selected = selectedId != null ? customerById(selectedId) : undefined
  const selectedLogins = selected ? loginsOf(selected.id) : []

  const save = async (): Promise<void> => {
    if (!editing) return
    if (!editing.name.trim()) return toast('Firma adı zorunludur.', 'error')
    try {
      if (!editing.id && wantsLogin) {
        if (!login.username.trim() || !login.password) return toast('Giriş bilgileri için kullanıcı adı ve şifre birlikte girilmelidir.', 'error')
        const created = await api('customers:createWithLogin', { customer: editing, login })
        toast(`Bayi ve giriş hesabı oluşturuldu — kullanıcı adı: ${login.username.trim()}`, 'success')
        setSelectedId(created.id)
      } else {
        const saved = await api('customers:save', editing)
        toast('Bayi kaydedildi.', 'success')
        if (!editing.id) setSelectedId(saved.id)
      }
      setEditing(null)
      setLogin(emptyLogin)
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  const del = async (): Promise<void> => {
    if (!confirmDelete) return
    try {
      await api('customers:delete', confirmDelete.id)
      toast('Bayi silindi.', 'success')
      setConfirmDelete(null)
      setEditing(null)
      setSelectedId(null)
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  const approve = async (u: User): Promise<void> => {
    try {
      await api('users:approve', u.id)
      toast(`${u.username} onaylandı; artık giriş yapabilir.`, 'success')
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  const doAttach = async (): Promise<void> => {
    if (!attach || attach.customerId === '') return toast('Bağlanacak bayiyi seçin.', 'error')
    try {
      await api('users:attach', { userId: attach.user.id, customerId: attach.customerId })
      toast(`${attach.user.username}, ${customerById(attach.customerId)?.name ?? 'bayi'} kartına bağlandı ve onaylandı.`, 'success')
      setSelectedId(attach.customerId)
      setAttach(null)
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  const removeUser = async (): Promise<void> => {
    if (!userDelete) return
    try {
      await api('users:delete', userDelete.id)
      toast(userDelete.approved ? 'Giriş hesabı silindi.' : 'Kayıt silindi.', 'success')
      setUserDelete(null)
      setUserForm(null)
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  const toggleActive = async (u: User): Promise<void> => {
    try {
      await api('users:save', { id: u.id, username: u.username, display_name: u.display_name, role: u.role, perms: u.perms, customer_id: u.customer_id, active: u.active ? 0 : 1 })
      toast(u.active ? `${u.username} pasife alındı; giriş yapamaz.` : `${u.username} yeniden aktif.`, 'success')
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  const hidePassword = (id: string): void => setRevealed(({ [id]: _, ...rest }) => rest)
  const reveal = async (u: User): Promise<void> => {
    if (u.id in revealed) return hidePassword(u.id)
    try {
      const password = await api('users:revealPassword', u.id)
      setRevealed((current) => ({ ...current, [u.id]: password }))
      window.setTimeout(() => hidePassword(u.id), 30_000)
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  const set = <K extends keyof CustomerInput>(k: K, v: CustomerInput[K]): void => setEditing((f) => (f ? { ...f, [k]: v } : f))
  const text = (k: keyof CustomerInput, label: string, type = 'text'): ReactNode => (
    <Field label={label}>{(id) => <input id={id} type={type} className="input" value={String(editing?.[k] ?? '')} onChange={(e) => set(k, e.target.value as never)} />}</Field>
  )
  const openNew = (): void => {
    setLogin(emptyLogin)
    setShowPassword(false)
    setEditing({ ...empty })
  }
  const seg = (id: Filter, label: string, count?: number, warn = false): ReactNode => (
    <button key={id} type="button" className={`seg-btn${filter === id ? ' on' : ''}${warn && count ? ' warn' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>
      {label}
      {count != null && count > 0 && <b>{count}</b>}
    </button>
  )

  const pendingPanel = pending.length > 0 && filter !== 'nologin' && filter !== 'inactive' && (
    <section className="dealer-pending" aria-labelledby="pending-title">
      <header>
        <UserCheck size={17} aria-hidden />
        <span id="pending-title">
          {pending.length} yeni kayıt onayınızı bekliyor
        </span>
        <small>— Onaylayın, tanıdığınız bir bayinin çalışanıysa o bayiye bağlayın ya da silin.</small>
      </header>
      {pending.map((u) => {
        const card = customerById(u.customer_id)
        const company = card?.name && card.name !== u.display_name ? card.name : ''
        return (
          <div key={u.id} className="dealer-pending-item">
            <div className="who">
              <strong>{u.display_name || u.username}</strong>
              <span className="small muted">
                {company ? `${company} · ` : ''}kullanıcı adı <span className="mono">{u.username}</span> · {date(u.created_at)}
              </span>
            </div>
            <div className="contact">
              {card?.phone ? (
                <a href={telHref(card.phone)}>
                  <Phone size={13} aria-hidden /> {card.phone}
                </a>
              ) : (
                <span className="missing">Telefon yok</span>
              )}
              {card?.email ? (
                <a href={`mailto:${card.email}`}>
                  <Mail size={13} aria-hidden /> {card.email}
                </a>
              ) : (
                <span className="missing">E-posta yok</span>
              )}
              {card?.city && (
                <span>
                  <MapPin size={13} aria-hidden /> {card.city}
                </span>
              )}
            </div>
            <div className="actions">
              <button className="btn primary sm" onClick={() => void approve(u)} aria-label={`${u.username} kaydını yeni bayi olarak onayla`}>
                <UserCheck size={14} aria-hidden /> Onayla
              </button>
              <button className="btn sm" onClick={() => setAttach({ user: u, customerId: '' })} aria-label={`${u.username} kaydını mevcut bir bayiye bağla`} title="Bu kişi zaten kayıtlı bir bayinin çalışanıysa">
                <Link2 size={14} aria-hidden /> Bayiye bağla
              </button>
              <button className="btn ghost icon sm" onClick={() => setUserDelete(u)} aria-label={`${u.username} kaydını sil`} title="Kaydı sil">
                <Trash2 size={15} aria-hidden />
              </button>
            </div>
          </div>
        )
      })}
    </section>
  )

  const orphanPanel = orphans.length > 0 && filter === 'all' && (
    <section className="dealer-pending" aria-label="Cari kartı olmayan girişler">
      <header>
        <KeyRound size={17} aria-hidden />
        <span>{orphans.length} giriş hesabının bayi kartı yok</span>
        <small>— Bir bayiye bağlayın; aksi hâlde sipariş veremez.</small>
      </header>
      {orphans.map((u) => (
        <div key={u.id} className="dealer-pending-item">
          <div className="who">
            <strong>{u.display_name || u.username}</strong>
            <span className="small muted">
              <span className="mono">{u.username}</span> · {ROLE_LABEL[u.role]}
            </span>
          </div>
          <div className="contact" />
          <div className="actions">
            <button className="btn sm" onClick={() => setAttach({ user: u, customerId: '' })}>
              <Link2 size={14} aria-hidden /> Bayiye bağla
            </button>
            <button className="btn ghost icon sm" onClick={() => setUserDelete(u)} aria-label={`${u.username} hesabını sil`}>
              <Trash2 size={15} aria-hidden />
            </button>
          </div>
        </div>
      ))}
    </section>
  )

  return (
    <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="toolbar">
        <input className="input" style={{ maxWidth: 300 }} type="search" placeholder="Firma, kullanıcı adı, telefon, şehir…" aria-label="Bayi ara" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg dealer-filters" role="group" aria-label="Filtre">
          {seg('all', 'Tümü', customers?.length)}
          {seg('pending', 'Onay bekleyen', pending.length, true)}
          {seg('nologin', 'Girişi yok', noLoginCount)}
          {seg('inactive', 'Pasif', inactiveCount)}
        </div>
        <span className="spacer" />
        {isAdmin && (
          <button className="btn primary" onClick={openNew}>
            <Plus size={16} aria-hidden /> Yeni bayi
          </button>
        )}
      </div>
      {loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : !customers ? (
        <Spinner />
      ) : (
        <>
          {pendingPanel}
          {orphanPanel}
          {filter === 'pending' ? (
            pending.length === 0 && <Empty title="Onay bekleyen kayıt yok" hint="Kayıt ol ile gelen yeni hesaplar burada görünür." />
          ) : rows.length === 0 ? (
            <Empty title={q.trim() ? 'Aramaya uyan bayi yok.' : filter === 'all' ? 'Bayi bulunamadı' : 'Bu filtrede bayi yok'} hint={q.trim() ? 'Başka bir arama deneyin.' : filter === 'all' ? 'Yeni bayi ekleyerek başlayın.' : undefined} />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Firma</th>
                  <th>Yetkili · Telefon</th>
                  <th>Girişler</th>
                  <th>Son giriş</th>
                  <th className="right">İskonto</th>
                  <th>Durum</th>
                  <th>
                    <span className="sr-only">İşlem</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ c, logins, last }) => (
                  <tr
                    key={c.id}
                    className={`dealer-row${selectedId === c.id ? ' selected' : ''}`}
                    tabIndex={0}
                    aria-label={`${c.name} ayrıntıları`}
                    onClick={() => setSelectedId(c.id)}
                    onKeyDown={(e) => {
                      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault()
                        setSelectedId(c.id)
                      }
                    }}
                  >
                    <td className="firm">
                      <strong>{c.name}</strong>
                      <span className="small muted">
                        <span className="mono">{c.code}</span>
                        {c.city ? ` · ${c.city}` : ''}
                      </span>
                    </td>
                    <td>
                      {c.contact && <div>{c.contact}</div>}
                      {c.phone && <div className="small nowrap">{c.phone}</div>}
                      {!c.contact && !c.phone && <span className="muted">—</span>}
                    </td>
                    <td>
                      {logins.length === 0 ? (
                        <span className="badge neutral">Giriş yok</span>
                      ) : (
                        <div className="login-chips">
                          {logins.map((u) => (
                            <span key={u.id} className={`login-chip${u.active ? '' : ' off'}${u.role === 'ara' ? ' staff' : ''}`} title={`${u.display_name || u.username} · ${ROLE_LABEL[u.role]} · ${u.active ? 'aktif' : 'pasif'}`}>
                              {u.username}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="small muted nowrap">{logins.length === 0 ? '—' : last ? when(last) : people ? '90 günde giriş yok' : '…'}</td>
                    <td className="right">
                      %{c.discount_pct}
                      {c.currency !== 'TRY' && <span className="small muted"> · {c.currency}</span>}
                    </td>
                    <td>{c.active ? <span className="badge ok">Aktif</span> : <span className="badge neutral">Pasif</span>}</td>
                    <td>
                      {isAdmin && (
                        <button
                          className="btn ghost icon sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditing({ ...c })
                          }}
                          aria-label={`${c.name} düzenle`}
                        >
                          <Pencil size={16} aria-hidden />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {selected && (
        <>
          <div className="backdrop" onClick={() => setSelectedId(null)} aria-hidden />
          <aside ref={drawerRef} className="drawer dealer-drawer" role="dialog" aria-modal="true" aria-labelledby="dd-title" tabIndex={-1}>
            <div className="drawer-head">
              <Building2 size={20} aria-hidden />
              <div className="dd-title">
                <h2 id="dd-title">{selected.name}</h2>
                <small>
                  <span className="mono">{selected.code}</span>
                  {selected.city ? ` · ${selected.city}` : ''} · {selected.active ? 'Aktif' : 'Pasif'} · %{selected.discount_pct} iskonto · {selected.currency}
                </small>
              </div>
              <button className="btn ghost icon sm" type="button" onClick={() => setSelectedId(null)} aria-label="Bayi panelini kapat">
                <X size={18} aria-hidden />
              </button>
            </div>
            <div className="drawer-body grid" style={{ gap: 18, alignContent: 'start' }}>
              <section className="dd-section" aria-labelledby="dd-card">
                <header>
                  <h3 id="dd-card">Cari kart</h3>
                  {isAdmin && (
                    <button className="btn sm" onClick={() => setEditing({ ...selected })}>
                      <Pencil size={14} aria-hidden /> Düzenle
                    </button>
                  )}
                </header>
                <dl className="dd-kv">
                  <div>
                    <dt>Yetkili</dt>
                    <dd>{selected.contact || '—'}</dd>
                  </div>
                  <div>
                    <dt>Telefon</dt>
                    <dd>{selected.phone ? <a href={telHref(selected.phone)}>{selected.phone}</a> : '—'}</dd>
                  </div>
                  <div>
                    <dt>E-posta</dt>
                    <dd>{selected.email ? <a href={`mailto:${selected.email}`}>{selected.email}</a> : '—'}</dd>
                  </div>
                  <div>
                    <dt>Vergi</dt>
                    <dd>{[selected.tax_office, selected.tax_no].filter(Boolean).join(' · ') || '—'}</dd>
                  </div>
                  <div className="span2">
                    <dt>Adres</dt>
                    <dd>{[selected.address, selected.city].filter(Boolean).join(', ') || '—'}</dd>
                  </div>
                  {selected.notes && (
                    <div className="span2">
                      <dt>Notlar</dt>
                      <dd>{selected.notes}</dd>
                    </div>
                  )}
                </dl>
              </section>

              <section className="dd-section" aria-labelledby="dd-logins">
                <header>
                  <h3 id="dd-logins">Giriş hesapları ({selectedLogins.length})</h3>
                  {isAdmin && (
                    <button className="btn sm" onClick={() => setUserForm(emptyUser({ customer_id: selected.id, display_name: selected.contact }))}>
                      <UserPlus size={14} aria-hidden /> Giriş ekle
                    </button>
                  )}
                </header>
                {selectedLogins.length === 0 ? (
                  <div className="dd-empty">
                    <KeyRound size={18} aria-hidden />
                    <span>Bu bayinin uygulamaya girişi yok; yalnızca cari kart var. Giriş ekleyin ki sipariş verebilsin.</span>
                  </div>
                ) : (
                  selectedLogins.map((u) => {
                    const extra = u.perms.filter((p) => p !== 'shelf' || u.role !== 'ara')
                    return (
                      <div key={u.id} className="dd-login">
                        <div className="name">
                          <span className={`login-chip${u.active ? '' : ' off'}${u.role === 'ara' ? ' staff' : ''}`}>{u.username}</span>
                          <span>{u.display_name}</span>
                          {!u.active && <span className="badge neutral">Pasif</span>}
                        </div>
                        <div className="tools">
                          <button className="btn ghost icon sm" onClick={() => void reveal(u)} aria-label={u.id in revealed ? `${u.username} şifresini gizle` : `${u.username} şifresini göster`} title={u.id in revealed ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                            {u.id in revealed ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
                          </button>
                          <button className="btn ghost icon sm" onClick={() => setUserForm({ ...u, password: '' })} aria-label={`${u.username} girişini düzenle`} title="Düzenle">
                            <Pencil size={16} aria-hidden />
                          </button>
                        </div>
                        <div className="meta">
                          <span>{ROLE_LABEL[u.role]}</span>
                          {extra.map((p) => (
                            <span key={p} title={PERM_INFO[p].hint}>
                              + {PERM_INFO[p].label}
                            </span>
                          ))}
                          <span>Son giriş: {lastSeen.has(u.id) ? when(lastSeen.get(u.id)) : people ? '90 günde yok' : '…'}</span>
                          <span>Kayıt: {date(u.created_at)}</span>
                        </div>
                        {u.id in revealed && (
                          <div className="pw">
                            {revealed[u.id] ? (
                              <>
                                <span className="muted">Şifre:</span>
                                <code>{revealed[u.id]}</code>
                                <button className="btn ghost icon sm" aria-label="Şifreyi kopyala" onClick={() => void api('clipboard:writeText', revealed[u.id] ?? '').then(() => toast('Şifre kopyalandı.', 'success'))}>
                                  <Copy size={14} aria-hidden />
                                </button>
                              </>
                            ) : (
                              <span className="muted">Şifre kayıtlı değil — düzenleyip yeni şifre belirleyin.</span>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </section>
            </div>
            <div className="drawer-foot">
              <button className="btn" onClick={() => go('activity')}>
                <Activity size={15} aria-hidden /> Hareketler
              </button>
              <span className="spacer" />
              {isAdmin && (
                <button className="btn danger" onClick={() => setConfirmDelete(selected)}>
                  <Trash2 size={15} aria-hidden /> Bayiyi sil
                </button>
              )}
            </div>
          </aside>
        </>
      )}

      {editing && (
        <Modal
          open
          title={editing.id ? `Bayi düzenle – ${editing.name}` : 'Yeni bayi'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>
                Vazgeç
              </button>
              <button className="btn primary" onClick={save}>
                Kaydet
              </button>
            </>
          }
        >
          <form
            className="grid g2"
            onSubmit={(e) => {
              e.preventDefault()
              void save()
            }}
          >
            {text('code', 'Bayi kodu (boşsa otomatik)')}
            {text('name', 'Firma adı *')}
            {text('contact', 'Yetkili')}
            {text('phone', 'Telefon', 'tel')}
            {text('email', 'E-posta', 'email')}
            {text('city', 'Şehir')}
            {text('tax_office', 'Vergi dairesi')}
            {text('tax_no', 'Vergi no')}
            <Field label="İskonto (%)" hint="Bu bayinin siparişlerine otomatik uygulanır">
              {(id) => <input id={id} className="input" inputMode="decimal" value={editing.discount_pct} onChange={(e) => set('discount_pct', Number(e.target.value.replace(',', '.')) || 0)} />}
            </Field>
            <Field label="Para birimi">
              {(id) => (
                <select id={id} className="select" value={editing.currency} onChange={(e) => set('currency', e.target.value as Currency)}>
                  <option value="TRY">TRY</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              )}
            </Field>
            <div style={{ gridColumn: 'span 2' }}>{text('address', 'Adres')}</div>
            <div style={{ gridColumn: 'span 2' }}>
              <Field label="Notlar">{(id) => <textarea id={id} className="input" rows={2} value={editing.notes} onChange={(e) => set('notes', e.target.value)} />}</Field>
            </div>
            <label className="check">
              <input type="checkbox" checked={!!editing.active} onChange={(e) => set('active', e.target.checked ? 1 : 0)} /> Aktif
            </label>
            {!editing.id && (
              <fieldset className="dealer-login" style={{ gridColumn: 'span 2' }}>
                <legend>
                  <KeyRound size={15} aria-hidden /> Giriş bilgileri <span className="muted">(isteğe bağlı)</span>
                </legend>
                <p className="small muted" style={{ margin: '0 0 10px' }}>
                  Doldurursanız bayi kartıyla birlikte onaylı bir giriş hesabı açılır; kişi bu bilgilerle hemen giriş yapabilir. Boş bırakırsanız yalnızca cari kart oluşur, girişi sonra da ekleyebilirsiniz.
                </p>
                <div className="grid g2">
                  <Field label={wantsLogin ? 'Kullanıcı adı *' : 'Kullanıcı adı'} hint="En az 3 karakter; harf, rakam, nokta, alt çizgi, tire">
                    {(id) => <input id={id} className="input" autoComplete="off" value={login.username} onChange={(e) => setLogin((l) => ({ ...l, username: e.target.value }))} />}
                  </Field>
                  <Field label={wantsLogin ? 'Şifre *' : 'Şifre'} hint="En az 6 karakter">
                    {(id) => (
                      <div className="row" style={{ gap: 6 }}>
                        <input id={id} className="input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={login.password} onChange={(e) => setLogin((l) => ({ ...l, password: e.target.value }))} />
                        <button type="button" className="btn ghost sm" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword}>
                          {showPassword ? 'Gizle' : 'Göster'}
                        </button>
                      </div>
                    )}
                  </Field>
                  <Field label="Ad soyad" hint="Boşsa yetkili adı ya da firma adı kullanılır">
                    {(id) => <input id={id} className="input" value={login.display_name} onChange={(e) => setLogin((l) => ({ ...l, display_name: e.target.value }))} />}
                  </Field>
                </div>
              </fieldset>
            )}
          </form>
        </Modal>
      )}

      {userForm && (
        <UserEditorModal
          initial={userForm}
          scope="dealer"
          customer={customerById(userForm.customer_id)}
          canDelete={!!userForm.id && userForm.id !== session?.user.id}
          onClose={() => setUserForm(null)}
          onSaved={() => {
            setUserForm(null)
            load()
          }}
          onDelete={() => setUserDelete(users.find((u) => u.id === userForm.id) ?? null)}
        />
      )}

      {attach && (
        <Modal
          open
          title={`Bayiye bağla – ${attach.user.display_name || attach.user.username}`}
          onClose={() => setAttach(null)}
          footer={
            <>
              <button className="btn" onClick={() => setAttach(null)}>
                Vazgeç
              </button>
              <button className="btn primary" onClick={() => void doAttach()}>
                <Link2 size={15} aria-hidden /> Bağla ve onayla
              </button>
            </>
          }
        >
          <p className="small muted" style={{ marginTop: 0 }}>
            Bu giriş seçtiğiniz bayinin kartına bağlanır ve onaylanır; kişi o bayi adına sipariş verir. Kayıt sırasında açılan boş kart silinir.
          </p>
          <Field label="Bayi">
            {(id) => (
              <select id={id} className="select" value={attach.customerId} onChange={(e) => setAttach({ ...attach, customerId: e.target.value ? Number(e.target.value) : '' })} data-initial-focus>
                <option value="">Bayi seçin…</option>
                {(customers ?? [])
                  .filter((c) => c.id !== attach.user.customer_id || loginsOf(c.id).length > 0)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.code}
                      {c.city ? ` · ${c.city}` : ''}
                    </option>
                  ))}
              </select>
            )}
          </Field>
        </Modal>
      )}

      <Confirm open={!!confirmDelete} title="Bayiyi sil" text={`${confirmDelete?.name} silinecek. Siparişleri korunur ancak bayi bağlantısı kalkar; giriş hesapları kartsız kalır.`} danger confirmLabel="Sil" onCancel={() => setConfirmDelete(null)} onConfirm={del} />
      <Confirm
        open={!!userDelete}
        title={userDelete?.approved ? 'Giriş hesabını sil' : 'Kaydı sil'}
        text={userDelete?.approved ? `${userDelete.username} hesabı silinecek; siparişler kalır. Bayi kartı, bilgisi girilmemiş boş bir kartsa onunla birlikte silinir.` : `${userDelete?.username} kaydı ve kayıt sırasında açılan boş kart silinecek.`}
        danger
        confirmLabel="Sil"
        onCancel={() => setUserDelete(null)}
        onConfirm={removeUser}
      />
    </section>
  )
}
