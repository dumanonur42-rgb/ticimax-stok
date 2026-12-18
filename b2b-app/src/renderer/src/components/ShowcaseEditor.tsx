import { EMPTY_BANNER, EMPTY_SHOWCASE, type Settings, type Showcase, type ShowcaseBanner } from '@shared/types'
import { Save } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { PhotoField } from '@/components/PhotoField'
import { Field } from '@/components/ui'
import { useApp } from '@/store/app'

const SLOTS = [
  { title: 'Büyük vitrin', hint: 'Ana sayfanın en büyük alanı. Fotoğraf sağda, yazılar solda durur.' },
  { title: 'Kampanya kutusu 1', hint: 'Sağ üstteki lacivert kutu; fotoğraf yuvarlak çerçevede görünür.' },
  { title: 'Kampanya kutusu 2', hint: 'Sağ alttaki sarı kutu.' }
] as const

function normalize(showcase: Showcase | undefined): Showcase {
  const source = showcase ?? EMPTY_SHOWCASE
  return {
    hero: { ...EMPTY_BANNER, ...source.hero },
    tiles: [0, 1].map((index) => ({ ...EMPTY_BANNER, ...source.tiles?.[index] })),
    skus: source.skus ?? []
  }
}

export function ShowcaseEditor({ s }: { s: Settings }): ReactNode {
  const { updateSettings, toast } = useApp()
  const [form, setForm] = useState(() => normalize(s.showcase))
  const [skuText, setSkuText] = useState(() => (s.showcase?.skus ?? []).join('\n'))
  const [saving, setSaving] = useState(false)
  const banners = [form.hero, ...form.tiles]
  const setBanner = (index: number, patch: Partial<ShowcaseBanner>): void =>
    setForm((current) =>
      index === 0
        ? { ...current, hero: { ...current.hero, ...patch } }
        : { ...current, tiles: current.tiles.map((tile, tileIndex) => (tileIndex === index - 1 ? { ...tile, ...patch } : tile)) }
    )
  const save = async (): Promise<void> => {
    setSaving(true)
    try {
      const skus = [...new Set(skuText.split(/[\n,;]+/).map((sku) => sku.trim()).filter(Boolean))]
      await updateSettings({ showcase: { ...form, skus } })
      toast('Vitrin kaydedildi. Bayiler ana sayfada görür.', 'success')
    } catch (error) {
      toast((error as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }
  const text = (index: number, key: 'label' | 'title' | 'text' | 'badge' | 'query', label: string, hint?: string): ReactNode => (
    <Field label={label} hint={hint}>
      {(id) => <input id={id} className="input" value={banners[index][key]} onChange={(event) => setBanner(index, { [key]: event.target.value })} />}
    </Field>
  )
  return (
    <div className="settings-stack">
      {SLOTS.map((slot, index) => (
        <section className="settings-group" key={slot.title}>
          <header>
            <h3>{slot.title}</h3>
            <p>{slot.hint} Başlık ve fotoğraf boşsa bu alan ana sayfada gösterilmez.</p>
          </header>
          <div className="settings-fields">
            <div className="span-all">
              <PhotoField label="Fotoğraf" hint="JPG veya PNG. Beyaz zeminli ürün fotoğrafı en iyi sonucu verir." folder="vitrin" value={banners[index].image} onChange={(image) => setBanner(index, { image })} />
            </div>
            {text(index, 'label', 'Üst etiket', 'Örn. ARALIK KAMPANYASI')}
            {text(index, 'title', 'Başlık')}
            {text(index, 'text', 'Açıklama')}
            {text(index, 'query', 'Tıklanınca aranacak', 'Ürünler sayfasında bu arama açılır. Örn. 62 ZZ veya SKF')}
            {index === 0 && text(index, 'badge', 'Yuvarlak rozet', 'Örn. %20 İNDİRİM. Boş bırakılabilir.')}
          </div>
        </section>
      ))}
      <section className="settings-group">
        <header>
          <h3>Kampanyalı ürünler</h3>
          <p>Ana sayfada gösterilecek ürün kodları, her satıra bir kod. İndirim etiketi, ürünün liste fiyatı satış fiyatından yüksekse kendiliğinden çıkar.</p>
        </header>
        <Field label="Ürün kodları">{(id) => <textarea id={id} className="input mono" rows={6} value={skuText} onChange={(event) => setSkuText(event.target.value)} placeholder={'6204-2RS\n6205-ZZ'} />}</Field>
      </section>
      <div className="row">
        <button className="btn primary" disabled={saving} onClick={() => void save()}>
          <Save size={16} aria-hidden /> {saving ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </div>
    </div>
  )
}
