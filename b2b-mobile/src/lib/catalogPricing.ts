import { effectivePrice } from '@shared/pricing'
import type { Product, Settings } from '@shared/types'

type RawPriceFields = {
  raw_price?: number | null
  raw_currency?: Product['currency']
  raw_list_price?: number | null
  raw_card_price?: number | null
}

type ProductWithRawPrices = Product & RawPriceFields

export function applyPricePolicy(products: Product[], settings: Settings): Product[] {
  return products.map((product) => {
    const source = product as ProductWithRawPrices
    const raw = {
      price: source.raw_price === undefined ? product.price : source.raw_price,
      currency: source.raw_currency ?? product.currency,
      list_price: source.raw_list_price === undefined ? product.list_price : source.raw_list_price,
      card_price: source.raw_card_price === undefined ? product.card_price : source.raw_card_price
    }
    const effective = effectivePrice({ ...product, ...raw }, settings)
    return {
      ...product,
      raw_price: raw.price,
      raw_currency: raw.currency,
      raw_list_price: raw.list_price,
      raw_card_price: raw.card_price,
      price: effective.price ?? raw.price,
      currency: effective.currency,
      list_price: effective.source === 'auto' ? null : raw.list_price,
      card_price: effective.source === 'auto' ? null : raw.card_price
    }
  })
}
