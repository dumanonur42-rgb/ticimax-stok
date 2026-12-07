import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'

const request = await readFile(new URL('../src/lib/catalogRequest.ts', import.meta.url), 'utf8')
const sync = await readFile(new URL('../src/lib/sync.ts', import.meta.url), 'utf8')
const storage = await readFile(new URL('../src/lib/catalogStorage.ts', import.meta.url), 'utf8')
const sharedPricing = await readFile(new URL('../../b2b-app/src/shared/pricing.ts', import.meta.url), 'utf8')
const catalogPricing = await readFile(new URL('../src/lib/catalogPricing.ts', import.meta.url), 'utf8')
const appStore = await readFile(new URL('../src/store/app.ts', import.meta.url), 'utf8')
const compile = source => ts.transpileModule(source.replace(/^import .*$/gm, '').replace(/^export /gm, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
const tick = () => new Promise(resolve => setImmediate(resolve))
function setup(delta, initialStall, fail = false, cacheVersion = delta ? '2' : null, options = {}) {
  let stall = initialStall
  let release
  let pages = 0
  const writes = []
  const signals = []
  const settings = options.cloudSettings ?? { show_prices_to_dealers: true }
  const initialSettings = options.initialSettings ?? settings
  const product = { id: 1, updated_at: '2026-01-01T00:00:00Z', active: true, deleted: false }
  let context
  const state = { session: { user: { role: 'admin' } }, settings: initialSettings, products: [], setSettings: value => {
    state.settings = value
    state.products = context.applyPricePolicy(state.products, value)
  } }
  async function response(stage, signal) {
    signals.push(signal)
    if (fail) throw new Error('network failure')
    if (stage === stall) return new Promise(resolve => { release = resolve })
    if (stage === 'generation') return { data: { value: '1' }, error: null }
    if (stage === 'page') return { data: options.noProductChanges ? [] : pages++ === 0 ? [product] : [], error: null }
    return settings
  }
  context = { AbortController, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 30)), clearTimeout,
    configurePermRestrictions: () => {}, hasPerm: () => true, useApp: { getState: () => state },
    loadSettings: signal => response('settings', signal),
    getState: async key => ({ catalog_generation: '1', products_cursor_time: delta ? '2025-01-01T00:00:00Z' : null,
      product_storage_policy: JSON.stringify({ role: 'admin', shelf: true, description: true, restrictShelf: false,
        restrictDescription: false, prices: true, showPricesToDealers: true }),
      product_cache_version: cacheVersion })[key],
    setState: async (key, value) => writes.push([key, value]),
    replaceProducts: async rows => writes.push(['replace', rows.length]), putProducts: async rows => writes.push(['put', rows.length]),
    removeProducts: async ids => writes.push(['remove', ids.length]), readProducts: async () => [],
    supabase: { from: table => {
      let signal
      const query = { then: (resolve, reject) => response(table === 'settings' ? 'generation' : 'page', signal).then(resolve, reject) }
      for (const method of ['select', 'eq', 'maybeSingle', 'gt', 'order', 'limit', 'or']) query[method] = () => query
      query.abortSignal = value => { signal = value; return query }
      return query
    } } }
  vm.createContext(context)
  vm.runInContext(compile(sharedPricing) + '\nglobalThis.effectivePrice = effectivePrice;\n' +
    compile(catalogPricing) + '\nglobalThis.applyPricePolicy = applyPricePolicy;\n' +
    compile(request) + '\nglobalThis.Cancelled = CatalogSyncAbortedError;\n' +
    compile(storage) + '\nglobalThis.StorageError = CatalogStorageError;\n' + compile(sync), context)
  if (options.initialProducts) state.products = context.applyPricePolicy(options.initialProducts, initialSettings)
  return { context, state, writes, signals, restart: () => { stall = null; pages = 0 }, release: () => release?.({ data: [product], error: null }) }
}
for (const delta of [false, true]) {
  const normal = setup(delta)
  const first = normal.context.syncCatalog()
  assert.equal(first, normal.context.syncCatalog(), 'Concurrent callers share exactly one promise')
  await first
  assert.ok(normal.writes.some(([key]) => key === 'products_cursor_time'))
  assert.ok(normal.signals.every(signal => signal instanceof AbortSignal))
  for (const stage of ['settings', 'generation', 'page']) for (const cancel of [true, false]) {
    const test = setup(delta, stage)
    const pending = test.context.syncCatalog()
    const rejected = assert.rejects(pending, cancel ? /iptal edildi/ : /zaman aşımına/)
    await tick()
    if (cancel) test.context.abortCatalogSync()
    await rejected
    assert.ok(test.signals.at(-1).aborted)
    assert.equal(test.writes.length, 0, 'No partial pages or cursor commit after cancelled request')
    test.restart()
    await test.context.syncCatalog()
    const written = test.writes.length
    test.release()
    await tick()
    assert.equal(test.writes.length, written, 'Late response cannot write stale products/cursors')
  }
}
const staleCache = setup(true, null, false, '1')
await staleCache.context.syncCatalog()
assert.ok(staleCache.writes.some(([key]) => key === 'replace'), 'A stale product cache version forces a full replacement')
assert.ok(staleCache.writes.some(([key, value]) => key === 'product_cache_version' && value === '2'))
const pricingEnabled = { show_prices_to_dealers: true, show_auto_prices: true, price_preference: 'auto', auto_disable_on_manual: false }
const pricingDisabled = { ...pricingEnabled, show_auto_prices: false }
const settingsOnlyPricing = setup(true, null, false, '2', {
  cloudSettings: pricingDisabled,
  initialSettings: pricingEnabled,
  initialProducts: [
    { id: 101, price: null, currency: 'TRY', list_price: null, card_price: null, auto_price: 100, price_source: 'manual' },
    { id: 102, price: 40, currency: 'TRY', list_price: 50, card_price: 45, auto_price: 100, price_source: 'auto' }
  ],
  noProductChanges: true
})
let pricedProducts = Array.from(settingsOnlyPricing.state.products)
assert.deepEqual(pricedProducts.map(item => item.price), [100, 100], 'Enabled auto pricing is initially applied')
assert.deepEqual(pricedProducts.map(item => item.currency), ['EUR', 'EUR'])
const settingsOnlyResult = await settingsOnlyPricing.context.syncCatalog()
assert.equal(settingsOnlyResult.changed, 0, 'The settings change returns no product changes')
assert.equal(settingsOnlyPricing.state.settings.show_auto_prices, false)
pricedProducts = Array.from(settingsOnlyPricing.state.products)
assert.deepEqual(pricedProducts.map(item => item.price), [null, 40], 'Settings are reapplied from raw manual prices without a product update')
assert.deepEqual(pricedProducts.map(item => item.currency), ['TRY', 'TRY'])
assert.deepEqual(pricedProducts.map(item => item.list_price), [null, 50])
assert.deepEqual(pricedProducts.map(item => item.card_price), [null, 45])
assert.deepEqual(pricedProducts.map(item => item.raw_price), [null, 40])
assert.deepEqual(pricedProducts.map(item => item.raw_currency), ['TRY', 'TRY'])
assert.deepEqual(pricedProducts.map(item => item.raw_list_price), [null, 50])
assert.deepEqual(pricedProducts.map(item => item.raw_card_price), [null, 45])
const failed = setup(false, null, true)
await assert.rejects(failed.context.syncCatalog(), /network failure/)
for (const method of ['getState', 'replaceProducts', 'putProducts', 'removeProducts', 'setState', 'readProducts']) {
  const test = setup(['putProducts', 'removeProducts'].includes(method))
  test.context[method] = async () => { throw new DOMException('Disk full', 'QuotaExceededError') }
  await assert.rejects(test.context.syncCatalog(), error => error instanceof test.context.StorageError && error.originalError.name === 'QuotaExceededError', `${method} storage errors are surfaced`)
}
const emptyContext = { AbortController, setTimeout, clearTimeout }
vm.runInNewContext(compile(request), emptyContext)
assert.equal(await emptyContext.catalogRequest(async () => null), null)
const aborted = new AbortController()
aborted.abort()
await assert.rejects(emptyContext.catalogRequest(() => assert.fail('Pre-aborted request must not start'), aborted.signal), /iptal edildi/)
const app = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8')
assert.match(app, /const onOffline[^\n]+abortCatalogSync\(\)/)
assert.match(app, /if \(error instanceof CatalogSyncAbortedError\) return/)
assert.match(app, /if \(result\.changed > 0\) \{[\s\S]*?setProducts\(result\.products\)/)
assert.ok(appStore.includes('products: applyPricePolicy(products, state.settings)'), 'Synced products capture raw prices before display policy is applied')
assert.ok(appStore.includes('products: applyPricePolicy(state.products, settings)'), 'Settings updates reapply policy from stored raw prices')
assert.ok(sync.includes('price: policy.hidePrices || row.price == null ? null : Number(row.price)'), 'Null cloud prices are preserved before policy application')
console.log('Catalog sync: ok (full/delta, settings-only price reapplication, coalescing, deadlines, offline abort/restart, errors)')
