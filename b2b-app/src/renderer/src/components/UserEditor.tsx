import { PERMS, type Customer, type Perm, type UserRole } from '@shared/types'
import { PERM_INFO, ROLE_PERMS } from '@shared/perms'
import { useState, type ReactNode } from 'react'
import { Field, Modal } from '@/components/ui'
import { api } from '@/lib/api'
import { ROLE_HINT, ROLE_LABEL } from '@/lib/format'
import { useApp } from '@/store/app'

export type UserForm = { id?: string; username: string; display_name: string; role: UserRole; perms: Perm[]; customer_id: number | null; password?: string; active: number }

export const emptyUser = (over: Partial<UserForm> = {}): UserForm => ({ username: '', display_name: '', role: 'bayi', perms: [], customer_id: null, password: '', active: 1, ...over })

/**
 * Login account editor shared by the Bayiler screen (dealer logins) and Ayarlar → Yöneticiler.
 * `scope: 'dealer'` pins the account to one dealer card; `scope: 'admin'` edits administrators only.
 */
export function UserEditorModal({
  initial,
  scope,
  customer,
  canDelete,
  onClose,
  onSaved,
  onDelete
}: {
  initial: UserForm
  scope: 'dealer' | 'admin'
  customer?: Customer | null
  canDelete: boolean
  onClose: () => void
  onSaved: () => void
  onDelete?: () => void
}): ReactNode {
  const restrictShelf = useApp((s) => s.settings?.restrict_shelf ?? false)
  const { toast } = useApp()
  const [f, setF] = useState<UserForm>(initial)
  const [capsLock, setCapsLock] = useState(false)
  const [busy, setBusy] = useState(false)
  const isNew = !f.id

  const save = async (): Promise<void> => {
    if (!f.username.trim()) return toast('Kullanıcı adı zorunludur.', 'error')
    if (isNew && !f.password) return toast('Yeni hesap için şifre girin.', 'error')
    setBusy(true)
    try {
      await api('users:save', { ...f, customer_id: scope === 'admin' ? null : f.customer_id })
      toast(isNew ? `Giriş hesabı oluşturuldu — kullanıcı adı: ${f.username.trim()}` : 'Hesap kaydedildi.', 'success')
      onSaved()
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const title = scope === 'admin' ? (isNew ? 'Yeni yönetici' : `Yönetici düzenle – ${f.username}`) : isNew ? `Giriş ekle – ${customer?.name ?? 'bayi'}` : `Giriş düzenle – ${f.username}`

  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      footer={
        <>
          {!isNew && canDelete && onDelete && (
            <button className="btn danger" style={{ marginRight: 'auto' }} onClick={onDelete}>
              Sil
            </button>
          )}
          <button className="btn" onClick={onClose}>
            Vazgeç
          </button>
          <button className="btn primary" onClick={save} disabled={busy}>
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
        {scope === 'dealer' && customer && (
          <p className="user-editor-owner" style={{ gridColumn: 'span 2' }}>
            <span className="muted small">Bağlı bayi</span>
            <strong>{customer.name}</strong>
            <span className="muted small mono">{customer.code}</span>
          </p>
        )}
        <Field label="Kullanıcı adı *" hint={isNew ? 'En az 3 karakter; harf, rakam, nokta, alt çizgi, tire' : undefined}>
          {(id) => <input id={id} className="input" autoComplete="off" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} data-initial-focus />}
        </Field>
        <Field label="Ad soyad" hint={scope === 'dealer' ? 'Hesabı kullanan kişi; boşsa firma adı görünür' : undefined}>
          {(id) => <input id={id} className="input" value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} />}
        </Field>
        {scope === 'dealer' && (
          <>
            <Field label="Rol">
              {(id) => (
                <select id={id} className="select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as UserRole })}>
                  <option value="bayi">{ROLE_LABEL.bayi}</option>
                  <option value="ara">{ROLE_LABEL.ara}</option>
                </select>
              )}
            </Field>
            <p className="muted small" style={{ margin: 0, alignSelf: 'end' }}>
              {ROLE_HINT[f.role]}
            </p>
            <fieldset className="perm-set" style={{ gridColumn: 'span 2' }}>
              <legend>Ek özellikler</legend>
              {PERMS.map((perm) => {
                const inherent = ROLE_PERMS[f.role].includes(perm) && !(perm === 'shelf' && restrictShelf)
                const checked = inherent || f.perms.includes(perm)
                return (
                  <label key={perm} className="check perm-check" title={PERM_INFO[perm].hint}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={inherent}
                      onChange={(e) => setF({ ...f, perms: e.target.checked ? [...f.perms, perm] : f.perms.filter((p) => p !== perm) })}
                    />
                    <span>
                      {PERM_INFO[perm].label}
                      {inherent && <span className="muted small"> · rolle gelir</span>}
                      <small className="muted">{PERM_INFO[perm].hint}</small>
                    </span>
                  </label>
                )
              })}
            </fieldset>
          </>
        )}
        {scope === 'admin' && (
          <p className="muted small" style={{ gridColumn: 'span 2', margin: 0 }}>
            {ROLE_HINT.admin}
          </p>
        )}
        <Field label={isNew ? 'Şifre *' : 'Yeni şifre (boş: değişmez)'} hint="En az 6 karakter">
          {(id) => (
            <input
              id={id}
              type="password"
              className="input"
              autoComplete="new-password"
              value={f.password ?? ''}
              onChange={(e) => setF({ ...f, password: e.target.value })}
              onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
              onBlur={() => setCapsLock(false)}
            />
          )}
        </Field>
        <label className="check" style={{ alignSelf: 'end' }}>
          <input type="checkbox" checked={!!f.active} onChange={(e) => setF({ ...f, active: e.target.checked ? 1 : 0 })} /> Aktif (giriş yapabilir)
        </label>
        {capsLock && (
          <p className="muted small" role="status" style={{ gridColumn: 'span 2', margin: 0 }}>
            Caps Lock açık.
          </p>
        )}
      </form>
    </Modal>
  )
}
