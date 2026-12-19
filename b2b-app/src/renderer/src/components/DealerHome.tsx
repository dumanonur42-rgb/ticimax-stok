import { bannerVisible, EMPTY_SHOWCASE, SUPPORT_CONTACTS, type FacetValue, type Product, type ShowcaseBanner } from '@shared/types'
import { effectivePrice } from '@shared/pricing'
import { brandOrigin, normalize } from '@shared/identity'
import { ArrowRight, Phone, Search, ShoppingCart } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import mark from '@/assets/mark.png'
import { WhatsAppIcon } from '@/components/ContactCard'
import { api, onEvent } from '@/lib/api'
import { brandLogo } from '@/lib/brandLogos'
import { money } from '@/lib/format'
import { useApp, useCart } from '@/store/app'
import '@/pages/dealer-home.css'

export function WelcomeBand({ name, cartCount }: { name: string; cartCount: number }): ReactNode {
  const { go, openCatalog } = useApp()
  const [query, setQuery] = useState('')
  const submit = (event: FormEvent): void => {
    event.preventDefault()
    openCatalog(query)
  }
  return (
    <section className="h6" aria-labelledby="welcome">
      <span className="gl" aria-hidden>
        <img src={mark} alt="" draggable={false} />
      </span>
      <span className="ey">YAMANSA BAYİ PORTALI</span>
      <h2 id="welcome">
        Hoş geldiniz{name && <>, <em>{name}</em></>}
      </h2>
      <p>Stok kodu, ölçü (örn. 25x52x15) veya marka ile arayın; ürünü sepete ekleyip sipariş oluşturun.</p>
      <div className="act">
        <form className="sr" role="search" onSubmit={submit}>
          <Search size={20} aria-hidden />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Stok kodu, ölçü veya marka ara" aria-label="Ürün ara" />
          <kbd>Ctrl+K</kbd>
          <b role="button" tabIndex={-1} onClick={() => openCatalog(query)}>Ürün ara</b>
        </form>
        <button type="button" className="ct" onClick={() => go('cart')}>
          <ShoppingCart size={18} aria-hidden /> Sepet {cartCount > 0 && <i>{cartCount}</i>}
        </button>
      </div>
    </section>
  )
}

function Banner({ banner, kind }: { banner: ShowcaseBanner; kind: 'big' | 'sa' | 'sb' }): ReactNode {
  const openCatalog = useApp((state) => state.openCatalog)
  const [badgeTop, ...badgeRest] = banner.badge.trim().split(/\s+/)
  return (
    <button type="button" className={`b6 ${kind}`} onClick={() => openCatalog(banner.query)}>
      {banner.label && <span className="ey">{banner.label}</span>}
      <h3>{banner.title}</h3>
      {banner.text && <p>{banner.text}</p>}
      {kind === 'big' ? (
        <span className="go">
          Ürünleri gör <ArrowRight size={16} aria-hidden />
        </span>
      ) : (
        <span className="lk">İncele →</span>
      )}
      {banner.image && kind === 'big' && <span className="sh s1" aria-hidden />}
      {banner.image &&
        (kind === 'sa' ? (
          <span className="di" aria-hidden>
            <img src={banner.image} alt="" draggable={false} />
          </span>
        ) : (
          <img className={`pi${kind === 'big' ? ' p1' : ''}`} src={banner.image} alt="" draggable={false} />
        ))}
      {kind === 'big' && badgeTop && (
        <span className="rz">
          <span>
            {badgeTop}
            {badgeRest.length > 0 && <small>{badgeRest.join(' ')}</small>}
          </span>
        </span>
      )}
    </button>
  )
}

/** Showcase banners; renders nothing until an admin fills them in under Ayarlar → Vitrin. */
export function ShowcaseBanners(): ReactNode {
  const showcase = useApp((state) => state.settings?.showcase) ?? EMPTY_SHOWCASE
  const hero = bannerVisible(showcase.hero) ? showcase.hero : null
  const tiles = (showcase.tiles ?? []).filter(bannerVisible).slice(0, 2)
  if (!hero && tiles.length === 0) return null
  const layout = hero && tiles.length === 2 ? '' : hero && tiles.length === 0 ? ' solo' : ' pair'
  return (
    <div className={`moz${layout}`}>
      {hero && <Banner banner={hero} kind="big" />}
      {tiles.map((tile, index) => (
        <Banner key={index} banner={tile} kind={index === 0 ? 'sa' : 'sb'} />
      ))}
    </div>
  )
}

/** The makers with the most products in stock, as logo tiles that open the catalog filtered to that maker. */
export function HomeBrands(): ReactNode {
  const openBrands = useApp((state) => state.openBrands)
  const [all, setAll] = useState(false)
  const [facet, setFacet] = useState<FacetValue[]>([])
  useEffect(() => {
    let active = true
    const load = (): void => {
      api('products:facets', { inStock: true, allBrands: true })
        .then((facets) => active && setFacet(facets.brand))
        .catch(() => undefined)
    }
    load()
    const off = onEvent('products:changed', load)
    return () => {
      active = false
      off()
    }
  }, [])
  const brands = useMemo(() => {
    const groups = new Map<string, { base: string; src: string; names: string[]; count: number }>()
    for (const { value, count } of facet) {
      const { base } = brandOrigin(value)
      const logo = brandLogo(base)
      if (!logo || logo.flag) continue
      const group = groups.get(logo.src) ?? { base, src: logo.src, names: [], count: 0 }
      group.names.push(value)
      group.count += count
      groups.set(logo.src, group)
    }
    return [...groups.values()].sort((a, b) => b.count - a.count)
  }, [facet])
  if (brands.length < 4) return null
  return (
    <section className={`mk6${all ? ' all' : ''}`} aria-labelledby="mk6-title">
      <header>
        <h3 id="mk6-title">Markalar</h3>
        {brands.length > 12 && (
          <button type="button" className="mk6-more" aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? 'Daha az göster' : `Tüm markalar (${brands.length})`}
          </button>
        )}
      </header>
      <div>
        {(all ? brands : brands.slice(0, 12)).map((brand) => (
          <button key={brand.src} type="button" onClick={() => openBrands(brand.names)} title={`${brand.base} ürünleri`} aria-label={`${brand.base} ürünleri`}>
            <img src={brand.src} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </section>
  )
}

export function CampaignProducts({ showPrices, onOpen }: { showPrices: boolean; onOpen: (product: Product) => void }): ReactNode {
  const { settings, session, toast } = useApp()
  const addToCart = useCart((state) => state.add)
  const skus = settings?.showcase?.skus
  const key = (skus ?? []).join('\n')
  const [products, setProducts] = useState<Product[]>([])
  useEffect(() => {
    const wanted = key ? key.split('\n') : []
    if (wanted.length === 0) {
      setProducts([])
      return
    }
    let active = true
    const load = (): void => {
      api('products:bySkus', wanted)
        .then((found) => {
          if (!active) return
          const order = new Map(wanted.map((sku, index) => [normalize(sku), index]))
          const exact = new Set(wanted.map((sku) => sku.toLocaleUpperCase('tr')))
          const rank = (product: Product): number => (exact.has(product.sku.toLocaleUpperCase('tr')) ? 0 : 2) + (product.stock > 0 ? 0 : 1)
          const seen = new Set<string>()
          setProducts(
            found
              .filter((product) => product.active && order.has(normalize(product.sku)))
              .sort((a, b) => (order.get(normalize(a.sku)) ?? 0) - (order.get(normalize(b.sku)) ?? 0) || rank(a) - rank(b))
              .filter((product) => !seen.has(normalize(product.sku)) && !!seen.add(normalize(product.sku)))
          )
        })
        .catch(() => undefined)
    }
    load()
    const off = onEvent('products:changed', load)
    return () => {
      active = false
      off()
    }
  }, [key])
  if (products.length === 0) return null
  const isAdmin = session?.user.role === 'admin'
  return (
    <section aria-labelledby="campaign-title">
      <div className="sh6">
        <div>
          <h2 id="campaign-title">Kampanyalı ürünler</h2>
        </div>
      </div>
      <div className="kamp">
        {products.map((product) => {
          const effective = effectivePrice(product, settings ?? {})
          const price = showPrices ? effective.price : null
          const list = product.list_price
          const off = price != null && list != null && list > price && effective.source === 'manual' ? Math.round((1 - price / list) * 100) : 0
          const inStock = product.stock > 0
          return (
            <div
              key={product.id}
              className="k6"
              role="button"
              tabIndex={0}
              onClick={() => onOpen(product)}
              onKeyDown={(event) => event.key === 'Enter' && event.target === event.currentTarget && onOpen(product)}
            >
              {off > 0 && <span className="of">%{off} indirim</span>}
              <div className="ph">{product.image ? <img src={product.image} alt="" loading="lazy" draggable={false} /> : <span className="none" aria-hidden />}</div>
              <div className="inf">
                <div className="top">
                  <span className="br">{brandOrigin(product.brand).base}</span>
                  <span className={`st${inStock ? '' : ' out'}`}>{inStock ? 'Stokta' : 'Stokta yok'}</span>
                </div>
                <span className="cd">{product.sku}</span>
                <div className="bt">
                  {showPrices &&
                    (price != null ? (
                      <span className="pr">
                        {off > 0 && <s>{money(list!, effective.currency)}</s>}
                        <b>{money(price, effective.currency)}</b>
                      </span>
                    ) : (
                      <span className="ask">Fiyat sorunuz</span>
                    ))}
                  <button
                    type="button"
                    className="ad"
                    disabled={(!inStock && !isAdmin) || effective.price == null}
                    aria-label={`${product.sku} sepete ekle`}
                    onClick={(event) => {
                      event.stopPropagation()
                      addToCart(product)
                      toast(`${product.sku} sepete eklendi.`, 'success')
                    }}
                  >
                    <ShoppingCart size={17} aria-hidden />
                    <span>Sepete ekle</span>
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function ContactBand(): ReactNode {
  const toast = useApp((state) => state.toast)
  const open = (url: string): void => {
    api('app:openExternal', url).catch((error) => toast(error.message, 'error'))
  }
  return (
    <section className="c6" aria-labelledby="contact-title">
      <div className="hd">
        <span className="ey">DESTEK</span>
        <h3 id="contact-title">Bize ulaşın</h3>
        <p>Sipariş, stok ve fiyat sorularınız için WhatsApp'tan yazın veya doğrudan arayın.</p>
      </div>
      {SUPPORT_CONTACTS.map((contact) => {
        const digits = contact.phone.replace(/\D/g, '')
        return (
          <div className="pe" key={contact.phone}>
            <span className="av" aria-hidden>
              {contact.name.split(' ').map((word) => word[0]).join('')}
            </span>
            <span className="nm">
              <strong>{contact.name}</strong>
              <span>{contact.phone}</span>
            </span>
            <span className="bs">
              <button type="button" className="x wa" onClick={() => open(`https://wa.me/${digits}`)}>
                <WhatsAppIcon size={17} /> WhatsApp
              </button>
              <button type="button" className="x ca" onClick={() => open(`tel:+${digits}`)}>
                <Phone size={16} aria-hidden /> Ara
              </button>
            </span>
          </div>
        )
      })}
    </section>
  )
}
