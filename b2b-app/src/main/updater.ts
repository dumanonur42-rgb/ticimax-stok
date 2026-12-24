import { app, BrowserWindow, powerMonitor } from 'electron'
import { autoUpdater } from 'electron-updater'
import type { UpdateState } from '@shared/types'
import { compareVersions } from '@shared/version'
import { flushActivity } from './activity'
import { quiesceAuth } from './cloud/client'
import { getSettings } from './repo/settings'

const CHECK_EVERY_MS = 30 * 60 * 1000
const FOCUS_CHECK_MIN_GAP_MS = 10 * 60 * 1000
const MAX_RETRY_MS = 30 * 60 * 1000
const RELEASE_REPO = 'dumanonur42-rgb/ticimax-stok'
const DESKTOP_TAG = /^b2b-v\d+\.\d+\.\d+$/

let state: UpdateState = { status: 'idle', current: app.getVersion() }
let lastCheckAt = 0
let retryDelay = 30_000
let retryTimer: NodeJS.Timeout | null = null
let downloaded = false
let installing = false
let authQuiesced = false
let authQuiescePromise: Promise<void> | null = null

function set(next: Partial<UpdateState>): void {
  state = { ...state, ...next, current: app.getVersion() }
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('update:changed')
}

function quiesceAuthOnce(): Promise<void> {
  if (authQuiesced) return Promise.resolve()
  if (!authQuiescePromise) {
    authQuiescePromise = quiesceAuth().finally(() => {
      authQuiesced = true
      authQuiescePromise = null
    })
  }
  return authQuiescePromise
}

async function prepareForInstall(): Promise<void> {
  let timeout: NodeJS.Timeout | undefined
  await Promise.race([
    Promise.allSettled([quiesceAuthOnce(), flushActivity()]).then(() => undefined),
    new Promise<void>((resolve) => {
      timeout = setTimeout(resolve, 5_000)
    })
  ])
  if (timeout) clearTimeout(timeout)
}

function installDownloadedUpdate(): void {
  void prepareForInstall()
    .then(() => autoUpdater.quitAndInstall(true, true))
    .catch((error: unknown) => {
      installing = false
      set({ status: 'downloaded' })
      console.warn('Güncellemenin kurulması başarısız.', error)
    })
}

export function updateState(): UpdateState {
  const minimumVersion = process.platform === 'win32' ? getSettings().min_version_windows : undefined
  return {
    ...state,
    required: !!minimumVersion && compareVersions(app.getVersion(), minimumVersion) < 0,
    storeBuild: !!process.windowsStore,
    minimumVersion
  }
}

/** Manual check from Ayarlar: unlike the background check it also retries after an earlier error. */
export function requestUpdateCheck(): void {
  if (process.windowsStore) throw new Error('Güncellemeler Microsoft Store üzerinden gelir.')
  if (!app.isPackaged) throw new Error('Güncelleme yalnızca kurulu uygulamada denetlenir.')
  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }
  checkForUpdates()
}

export function installUpdateNow(): void {
  if (!downloaded || installing) return
  installing = true
  set({ status: 'installing' })
  installDownloadedUpdate()
}

/** Store (AppX) installs are updated by the Microsoft Store itself; the GitHub updater must stay off there. */
const selfUpdating = (): boolean => app.isPackaged && !process.windowsStore

function retrySilently(): void {
  if (retryTimer) return
  const delay = retryDelay
  retryDelay = Math.min(MAX_RETRY_MS, retryDelay * 2)
  retryTimer = setTimeout(() => {
    retryTimer = null
    checkForUpdates()
  }, delay)
}

export function checkForUpdates(): void {
  if (!selfUpdating()) return
  if (state.status === 'checking' || state.status === 'available' || state.status === 'downloading' || state.status === 'downloaded' || state.status === 'installing') return
  lastCheckAt = Date.now()
  set({ status: 'checking', message: undefined })
  pinDesktopRelease()
    .then(() => autoUpdater.checkForUpdates())
    .catch((error: Error) => {
      console.warn('Güncelleme denetimi başarısız.', error)
      set({ status: 'error', message: `Güncelleme denetlenemedi: ${error.message}` })
      retrySilently()
    })
}

/**
 * The repository also publishes Android / mobile-web releases. electron-updater reads GitHub's "latest release",
 * which has no `latest.yml` whenever one of those is newer, so the feed is pinned to the newest `b2b-v*` release.
 * When the release list cannot be read the built-in GitHub lookup is used unchanged.
 */
async function pinDesktopRelease(): Promise<void> {
  try {
    const response = await fetch(`https://api.github.com/repos/${RELEASE_REPO}/releases?per_page=30`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(10_000)
    })
    if (!response.ok) return
    const releases = (await response.json()) as { tag_name: string; draft: boolean; prerelease: boolean; assets: { name: string }[] }[]
    const newest = releases
      .filter((r) => !r.draft && !r.prerelease && DESKTOP_TAG.test(r.tag_name) && r.assets.some((a) => a.name === 'latest.yml'))
      .sort((a, b) => compareVersions(b.tag_name.replace('b2b-v', ''), a.tag_name.replace('b2b-v', '')))[0]
    if (newest) autoUpdater.setFeedURL({ provider: 'generic', url: `https://github.com/${RELEASE_REPO}/releases/download/${newest.tag_name}` })
  } catch (error) {
    console.warn('Sürüm listesi okunamadı; varsayılan güncelleme kaynağı kullanılıyor.', error)
  }
}

function checkOnFocus(): void {
  if (Date.now() - lastCheckAt >= FOCUS_CHECK_MIN_GAP_MS) checkForUpdates()
}

function installIfIdle(): void {
  if (!downloaded || installing) return
  const windows = BrowserWindow.getAllWindows()
  const allHidden = windows.length === 0 || windows.every((w) => w.isMinimized() || !w.isVisible())
  if (allHidden || powerMonitor.getSystemIdleTime() >= 300) {
    installing = true
    set({ status: 'installing' })
    installDownloadedUpdate()
  }
}

export function startUpdater(): void {
  app.on('before-quit', () => {
    if (!authQuiesced) void quiesceAuthOnce()
  })
  if (!selfUpdating()) return
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowDowngrade = false
  autoUpdater.logger = null
  autoUpdater.on('checking-for-update', () => set({ status: 'checking' }))
  autoUpdater.on('update-not-available', () => {
    retryDelay = 30_000
    set({ status: 'idle', version: undefined, percent: undefined, message: undefined, checkedAt: Date.now() })
  })
  autoUpdater.on('update-available', (info) => set({ status: 'downloading', version: info.version, percent: 0 }))
  autoUpdater.on('download-progress', (p) => set({ status: 'downloading', percent: Math.round(p.percent) }))
  autoUpdater.on('update-downloaded', (info) => {
    downloaded = true
    set({ status: 'downloaded', version: info.version, percent: 100 })
    if (updateState().required) {
      installing = true
      set({ status: 'installing' })
      setTimeout(installDownloadedUpdate, 400)
    } else if (powerMonitor.getSystemIdleTime() >= 300) {
      installIfIdle()
    }
  })
  autoUpdater.on('error', (error) => {
    console.warn('Güncelleme başarısız.', error)
    set({ status: 'error', message: `Güncelleme denetlenemedi: ${error.message}` })
    retrySilently()
  })

  setTimeout(checkForUpdates, 15_000)
  setInterval(checkForUpdates, CHECK_EVERY_MS)
  app.on('browser-window-focus', checkOnFocus)
  setInterval(installIfIdle, 30_000)
}
