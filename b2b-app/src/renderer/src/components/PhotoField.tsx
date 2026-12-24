import { ImagePlus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { useApp } from '@/store/app'

/** Photo slot for admins: pick a file (uploaded to the shared media bucket) or clear it. */
export function PhotoField({ label, hint, folder, value, onChange }: { label: string; hint?: string; folder: 'vitrin' | 'urun'; value: string; onChange: (url: string) => void }): ReactNode {
  const toast = useApp((state) => state.toast)
  const [busy, setBusy] = useState(false)
  const pick = async (): Promise<void> => {
    setBusy(true)
    try {
      const url = await api('media:upload', folder)
      if (url) onChange(url)
    } catch (error) {
      toast((error as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="photo-field">
      <span className="photo-field-thumb">{value ? <img src={value} alt="" /> : <ImagePlus size={22} aria-hidden />}</span>
      <span className="photo-field-text">
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <button type="button" className="btn sm" disabled={busy} onClick={() => void pick()}>
        {busy ? 'Yükleniyor…' : value ? 'Değiştir' : 'Fotoğraf seç'}
      </button>
      {value && (
        <button type="button" className="btn sm ghost" aria-label={`${label} kaldır`} onClick={() => onChange('')}>
          <Trash2 size={14} aria-hidden />
        </button>
      )}
    </div>
  )
}
