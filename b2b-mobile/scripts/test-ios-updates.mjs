import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'

const source = await readFile(new URL('../src/lib/updates.ts', import.meta.url), 'utf8')
const network = await readFile(new URL('../src/lib/networkRequest.ts', import.meta.url), 'utf8')
const js = ts.transpileModule(source.replace(/^import .*\n/gm, ''), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText
for (const platform of ['ios', 'web', 'android']) {
  let calls = 0
  let manifest = { version: '1.0.11', versionCode: 12, apkUrl: 'https://github.com/dumanonur42-rgb/ticimax-stok/releases/download/b2b-android-v1.0.11/app.apk', sha256: 'a'.repeat(64) }
  const api = {}
  const context = vm.createContext({
    exports: api, __APP_VERSION__: '1.0.12', console, Date, AbortController, setTimeout, clearTimeout,
    Capacitor: { getPlatform: () => platform },
    CapacitorApp: { getInfo: async () => ({ version: '1.0.10', build: '11' }) },
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator: { onLine: true },
    fetch: async () => { calls++; return { ok: true, json: async () => manifest } },
    compareVersions: (a, b) => a.localeCompare(b),
    AppUpdate: new Proxy({}, { get: () => () => { throw new Error('Unexpected native call') } }),
    CapacitorUpdater: new Proxy({}, { get: () => () => { throw new Error('Unexpected updater call') } })
  })
  vm.runInContext(ts.transpileModule(network.replace(/^export /gm, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, context)
  vm.runInContext(js, context)
  if (platform === 'android') {
    assert.equal((await api.checkAndroidUpdate()).version, '1.0.11', 'A newer native APK is offered despite a newer live web bundle')
    manifest = { ...manifest, version: '1.0.10', versionCode: 11 }
    assert.equal(await api.checkAndroidUpdate(), null)
    manifest = {}
    await assert.rejects(api.checkAndroidUpdate(), /Invalid Android update manifest/)
    assert.equal(calls, 3)
  } else {
    assert.equal(await api.checkAndroidUpdate(), null)
    await api.checkLiveUpdate()
    await api.completePendingFlexibleUpdate()
    await (await api.startFlexibleUpdateListener()).remove()
    assert.equal(calls, 0)
  }
}
console.log('Update platform gates: ok (iOS/web inert; Android update, empty, invalid manifest)')
