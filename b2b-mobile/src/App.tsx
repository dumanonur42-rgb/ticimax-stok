import { App as CapacitorApp } from '@capacitor/app'
import { AppUpdate, AppUpdateAvailability } from '@capawesome/capacitor-app-update'
import { Capacitor } from '@capacitor/core'
import { Network } from '@capacitor/network'
import { Share } from '@capacitor/share'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import { useVirtualizer } from '@tanstack/react-virtual'
import {
  Check, ClipboardList, Copy, Home, Minus, ChevronDown,
  PackageSearch, Plus, RefreshCw, Search, Send, ShoppingCart, SlidersHorizontal,
  Trash2, UserRound, X, Eye, EyeOff, WifiOff, Phone, Download,
  Package, Table2, LayoutGrid, ArrowUp, ArrowDown, ArrowUpDown, Box, MapPin, ChevronRight,
  Monitor, Moon, Sun, Building2, IdCard, Lock, LogIn, UserPlus, CircleAlert, CircleCheck, Mail
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { explainProductCode } from './lib/bearingCodes'
import { brandLabel, brandOrigin, normalize } from '@shared/identity'
import {
  availableCopyColumns,
  COPY_COLUMN_LABELS,
  COPY_COLUMN_PRESETS,
  copyPresetFor,
  loadCopyColumns,
  productsToClipboard,
  saveCopyColumns,
  type CopyColumn
} from '@shared/copy'
import { hasPerm } from '@shared/perms'
import { copyToClipboard } from './lib/clipboard'
import { openExternal } from './lib/external'
import { dismissIOSKeyboard } from './lib/iosKeyboard'
import { priceFor } from '@shared/price'
import { SUPPORT_CONTACTS, bannerVisible, type Customer, type Order, type Product, type Settings, type Session, type ShowcaseBanner } from '@shared/types'
import { compareVersions } from '@shared/version'
import { cacheOrder, cacheOrders, cancelOrder, createOrder, dashboardOrders, deleteMyAccount, getOrder, listCustomers, listOrders, loadSettings, readCachedOrder, readCachedOrders, restoreSession, signIn, signOut, signUp } from './lib/cloud'
import { cancelActivitySearch, flushActivity, logActivity, scheduleActivitySearch, setActivitySession } from './lib/activity'
import { displayPrice, money, num, STATUS_LABEL } from './lib/format'
import { readProducts } from './lib/idb'
import { purgeLegacyWebDataIfNeeded } from './lib/legacyWebData'
import { SystemInsets } from './lib/systemInsets'
import { indexProducts, searchProducts, type DimensionFilters, type SearchEntry } from './lib/search'
import { indexProductVariants, productVariantKey } from './lib/productVariants'
import { abortCatalogSync, debounceSync, refreshSettings, startRealtime, syncCatalog } from './lib/sync'
import { CatalogSyncAbortedError } from './lib/catalogRequest'
import { CatalogStorageError } from './lib/catalogStorage'
import { androidReleasesPage, checkAndroidUpdate, checkLiveUpdate, completePendingFlexibleUpdate, minimumVersionFor, startFlexibleUpdateListener, type AndroidUpdate } from './lib/updates'
import { useApp, useCart, type Tab, type ThemePreference } from './store/app'
import { BoxBadge } from './components/BoxBadge'
import { BrandMark } from './components/BrandMark'
import { brandLogo } from './lib/brandLogos'
import { ProductPhoto } from './components/ProductPhoto'
import { locationLabel, shelfBreakdown, shelfQuantitySummary, type ShelfBreakdownItem } from '@shared/locations'
import { GlobeScene } from './components/GlobeScene'
import logo from './assets/logo.png'
import mark from './assets/mark.png'

const APP_VERSION = __APP_VERSION__
const CART_ADDED_EVENT = 'yamansa:cart-added'

function userFacingError(error: unknown): string {
  return error instanceof Error ? error.message : 'Bir sorun oluştu. Yeniden deneyin.'
}

function focusOnEnter(id: string): (event: ReactKeyboardEvent<HTMLInputElement>) => void {
  return (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    const next = document.getElementById(id)
    if (Capacitor.getPlatform() === 'ios' && next instanceof HTMLInputElement && ['words', 'sentences'].includes(next.autocapitalize) && !next.value) {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      const blurredElement = document.activeElement
      window.setTimeout(() => {
        if (next.isConnected && !next.disabled && !next.value && document.visibilityState === 'visible' && document.activeElement === blurredElement) next.focus()
      }, 75)
      return
    }
    next?.focus()
  }
}

function LoginField({ id, label, icon, optional, error, action, children }: {
  id: string
  label: string
  icon: ReactNode
  optional?: boolean
  error?: string
  action?: ReactNode
  children: ReactNode
}): ReactNode {
  return (
    <div className={`login-field${error ? ' invalid' : ''}`}>
      <label htmlFor={id}>{label}{optional && <small>İsteğe bağlı</small>}</label>
      <div className="login-input">
        {icon}
        {children}
        {action}
      </div>
      {error && <p className="login-field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}

function external(url: string, onToast = useApp.getState().showToast): void {
  void openExternal(url).catch(() => onToast('Bağlantı açılamadı.'))
}

export default function App(): ReactNode {
  const platform = Capacitor.getPlatform()
  const state = useApp()
  const refreshCart = useCart((cartState) => cartState.refresh)
  const clearCart = useCart((cartState) => cartState.clear)
  const cartLineCount = useCart((cartState) => cartState.lines.length)
  const {
    tab, session, settings, customers, products, online, syncBusy,
    toast, sheet, selectedProduct, selectedOrderId, setTab, setSession, setSettings,
    setCustomers, setProducts, setOnline, setSyncBusy,
    showToast, setSheet, setSelectedOrderId, themePreference, setThemePreference
  } = state
  const [booting, setBooting] = useState(true)
  const [bootMinimumElapsed, setBootMinimumElapsed] = useState(false)
  const [bootOverlayStage, setBootOverlayStage] = useState<'visible' | 'fading' | 'hidden'>('visible')
  const [globeSize] = useState(() => Math.round(Math.max(200, Math.min(300, window.innerWidth * 0.62, window.innerHeight * 0.62, window.innerHeight - 184))))
  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [loginFieldError, setLoginFieldError] = useState<'username' | 'company' | 'phone' | 'email' | 'password' | 'password2' | null>(null)
  const [loginMode, setLoginMode] = useState<'login' | 'register'>('login')
  const [loginNotice, setLoginNotice] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [password2, setPassword2] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [homeCatalogStatus, setHomeCatalogStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [homeOpenOrders, setHomeOpenOrders] = useState<number | null>(null)
  const [ordersLoaded, setOrdersLoaded] = useState(0)
  const onOrdersLoaded = useCallback(() => setOrdersLoaded((value) => value + 1), [])
  const [update, setUpdate] = useState<AndroidUpdate | null>(null)
  const [requiredUpdate, setRequiredUpdate] = useState<{ platform: 'android' | 'ios'; version: string; url?: string } | null>(null)
  const [orderRefresh, setOrderRefresh] = useState(0)
  const [copySheetOpen, setCopySheetOpen] = useState(false)
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const dark = themePreference === 'dark' || (themePreference === 'system' && systemDark)
  const syncRetryCount = useRef(0)
  const syncRetryAt = useRef(0)
  const syncRetryTimer = useRef<number | null>(null)
  const syncNowRef = useRef<() => Promise<void>>(async () => undefined)
  const appReadyNotified = useRef(false)
  const copySheetOpenRef = useRef(false)
  const backInterceptRef = useRef<(() => void) | null>(null)
  const searchIndex = useMemo(() => indexProducts(products), [products])
  const productVariants = useMemo(() => indexProductVariants(products), [products])

  useEffect(() => { setHomeOpenOrders(null) }, [session?.user.id])

  useEffect(() => {
    if (!session || !online) return
    let active = true
    void dashboardOrders().then((data) => {
      if (active) setHomeOpenOrders(data.openOrders)
    }).catch(() => undefined)
    return () => { active = false }
  }, [session?.user.id, online, orderRefresh, ordersLoaded])

  useEffect(() => {
    const timeout = window.setTimeout(() => setBootMinimumElapsed(true), 1400)
    return () => window.clearTimeout(timeout)
  }, [])

  useEffect(() => {
    if (!bootMinimumElapsed || booting || bootOverlayStage !== 'visible') return
    setBootOverlayStage('fading')
  }, [bootMinimumElapsed, booting, bootOverlayStage])

  useEffect(() => {
    if (bootOverlayStage !== 'fading') return
    const timeout = window.setTimeout(() => setBootOverlayStage('hidden'), 350)
    return () => window.clearTimeout(timeout)
  }, [bootOverlayStage])

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || appReadyNotified.current) return
    appReadyNotified.current = true
    if (Capacitor.getPlatform() === 'android') {
      void CapacitorUpdater.notifyAppReady().catch((error) => console.warn('Updater startup failed', error))
    }
  }, [])

  const syncNow = useCallback(async () => {
    if (!useApp.getState().session) return
    if (navigator.onLine === false) {
      setOnline(false)
      if (!useApp.getState().products.length) setHomeCatalogStatus('error')
      return
    }
    if (Date.now() < syncRetryAt.current) {
      if (!useApp.getState().products.length) setHomeCatalogStatus('error')
      return
    }
    if (!useApp.getState().products.length) setHomeCatalogStatus('loading')
    setSyncBusy(true)
    try {
      const result = await syncCatalog()
      setHomeCatalogStatus('ready')
      syncRetryCount.current = 0
      syncRetryAt.current = 0
      if (syncRetryTimer.current !== null) window.clearTimeout(syncRetryTimer.current)
      syncRetryTimer.current = null
      if (result.changed > 0) {
        const scrollElement = document.querySelector<HTMLElement>('.catalog-scroll')
        const scrollTop = scrollElement?.scrollTop
        setProducts(result.products)
        refreshCart(result.products)
        if (scrollElement && scrollTop !== undefined) {
          requestAnimationFrame(() => { scrollElement.scrollTop = scrollTop })
        }
      }
      setOnline(true)
      try {
        await refreshSettings()
      } catch {
        if (!navigator.onLine) setOnline(false)
      }
    } catch (error) {
      if (error instanceof CatalogSyncAbortedError) return
      if (error instanceof CatalogStorageError) {
        if (!useApp.getState().products.length) setHomeCatalogStatus('error')
        showToast(error.message)
        return
      }
      setOnline(false)
      if (!useApp.getState().products.length) setHomeCatalogStatus('error')
      console.warn('Catalog sync failed', error)
      syncRetryCount.current += 1
      const delay = Math.min(5 * 60_000, 15_000 * 2 ** Math.min(syncRetryCount.current - 1, 5))
      syncRetryAt.current = Date.now() + delay
      if (syncRetryTimer.current !== null) window.clearTimeout(syncRetryTimer.current)
      syncRetryTimer.current = window.setTimeout(() => {
        syncRetryTimer.current = null
        if (navigator.onLine) void syncNowRef.current()
      }, delay)
    } finally {
      setSyncBusy(false)
    }
  }, [refreshCart, setOnline, setProducts, setSettings, setSyncBusy, showToast])
  syncNowRef.current = syncNow

  useEffect(() => {
    let active = true
    let networkListener: { remove: () => Promise<void> } | undefined
    void (async () => {
      try {
        if (await purgeLegacyWebDataIfNeeded()) return
        const cached = await readProducts()
        if (active && cached.length) setProducts(cached)
      } catch {
        if (active) showToast('Yerel katalog açılamadı.')
      }
      try {
        const restored = await restoreSession()
        if (active && restored) {
          setSession(restored)
          setActivitySession(restored.user.id)
          logActivity({ kind: 'login', detail: { restored: true } })
        } else if (active) {
          setProducts([])
          setCustomers([])
          clearCart()
        }
      } catch {
        if (active && navigator.onLine) showToast('Oturum bilgisi yenilenemedi. Yeniden giriş yapın.')
      } finally {
        if (active) setBooting(false)
      }
    })()
    const verifySession = (): void => {
      if (!useApp.getState().session) return
      void restoreSession().then((restored) => {
        if (restored) {
          setSession(restored)
          setActivitySession(restored.user.id)
        } else {
          setSession(null)
          setProducts([])
          setCustomers([])
          clearCart()
        }
      }).catch(() => undefined)
    }
    const onOnline = (): void => { setOnline(true); void syncNow(); verifySession() }
    const onOffline = (): void => { abortCatalogSync(); setOnline(false); setLoginError('') }
    const onSessionRestored = (event: Event): void => {
      const restored = (event as CustomEvent<Session | null>).detail
      if (restored) {
        setSession(restored)
        setActivitySession(restored.user.id)
      } else {
        setSession(null)
        setProducts([])
        setCustomers([])
        clearCart()
      }
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('yamansa:session-restored', onSessionRestored)
    let disposed = false
    if (platform === 'android' || platform === 'ios') {
      void Network.addListener('networkStatusChange', (status) => {
        if (status.connected) onOnline()
        else onOffline()
      }).then((listener) => {
        if (disposed) void listener.remove()
        else networkListener = listener
      })
      void Network.getStatus().then((status) => {
        if (status.connected) setOnline(true)
        else onOffline()
      }).catch(() => undefined)
    }
    return () => {
      active = false
      disposed = true
      void networkListener?.remove()
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('yamansa:session-restored', onSessionRestored)
    }
  }, [platform, setProducts, setSession, setOnline, setCustomers, clearCart, showToast, setSheet, syncNow])

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android' || platform !== 'android') return
    let active = true
    let resumeHandle: { remove: () => Promise<void> } | undefined
    let pauseHandle: { remove: () => Promise<void> } | undefined
    let flexibleHandle: { remove: () => Promise<void> } | undefined
    const checkUpdates = async (): Promise<void> => {
      if (document.visibilityState !== 'visible') return
      void checkLiveUpdate()
      await completePendingFlexibleUpdate()
      let currentVersion = APP_VERSION
      try {
        currentVersion = (await CapacitorApp.getInfo()).version || APP_VERSION
      } catch (error) {
        console.warn(`${platform} version lookup failed`, error)
      }
      const minimum = minimumVersionFor(platform, settings)
      const forced = !!minimum && compareVersions(currentVersion, minimum) < 0
      if (forced && active) setRequiredUpdate({ platform, version: minimum, ...(platform === 'android' ? { url: androidReleasesPage() } : {}) })
      if (navigator.onLine === false) return
      try {
        const info = await AppUpdate.getAppUpdateInfo()
        const storeCurrentVersion = info.currentVersionName || currentVersion
        const storeForced = !!minimum && compareVersions(storeCurrentVersion, minimum) < 0
        if (storeForced && active) setRequiredUpdate({ platform, version: minimum, url: androidReleasesPage() })
        else if (!forced && active) setRequiredUpdate(null)
        if (info.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE) {
          if (storeForced) await AppUpdate.performImmediateUpdate()
          else await AppUpdate.startFlexibleUpdate()
          return
        }
      } catch (error) {
        console.warn('Play update lookup failed; checking GitHub APK releases', error)
        try {
          const available = await checkAndroidUpdate()
          if (!active) return
          if (forced) setRequiredUpdate({ platform, version: minimum, url: available?.url ?? androidReleasesPage() })
          else if (available) {
            setUpdate(available)
            setSheet('update')
          }
        } catch (fallbackError) {
          console.warn('GitHub APK update lookup failed', fallbackError)
        }
      }
    }
    const runLiveCheck = (): void => { if (document.visibilityState === 'visible') void checkLiveUpdate() }
    void checkLiveUpdate()
    void checkUpdates()
    void startFlexibleUpdateListener().then((handle) => { flexibleHandle = handle }).catch((error) => console.warn('Flexible update listener failed', error))
    void CapacitorApp.addListener('resume', checkUpdates).then((handle) => { resumeHandle = handle })
    void CapacitorApp.addListener('pause', () => { void completePendingFlexibleUpdate() }).then((handle) => { pauseHandle = handle })
    const interval = window.setInterval(runLiveCheck, 30 * 60_000)
    return () => {
      active = false
      window.clearInterval(interval)
      void resumeHandle?.remove()
      void pauseHandle?.remove()
      void flexibleHandle?.remove()
    }
  }, [platform, settings.min_version_android, settings.min_version_ios, setSheet])

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'ios' || platform !== 'ios') return
    let active = true
    let checkId = 0
    let resumeHandle: { remove: () => Promise<void> } | undefined
    const checkUpdates = async (): Promise<void> => {
      const id = ++checkId
      let currentVersion = APP_VERSION
      try {
        currentVersion = (await CapacitorApp.getInfo()).version || APP_VERSION
      } catch (error) {
        console.warn('iOS version lookup failed', error)
      }
      const version = minimumVersionFor('ios', settings)
      if (active && id === checkId) {
        setRequiredUpdate(version && compareVersions(currentVersion, version) < 0 ? { platform: 'ios', version } : null)
      }
    }
    void checkUpdates()
    void CapacitorApp.addListener('resume', checkUpdates).then((handle) => {
      if (active) resumeHandle = handle
      else void handle.remove()
    }).catch((error) => console.warn('iOS update resume listener failed', error))
    return () => {
      active = false
      void resumeHandle?.remove()
    }
  }, [platform, settings.min_version_ios])

  useEffect(() => {
    if (!session) return
    void syncNow()
    if (session.user.role === 'admin') void listCustomers().then(setCustomers).catch(() => setCustomers([]))
    const syncDebounced = (): void => debounceSync(() => {
      if (document.visibilityState === 'visible') void syncNow()
    })
    const stopRealtime = startRealtime(syncDebounced)
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') void syncNow()
    }, 60_000)
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') void syncNow()
    }
    document.addEventListener('visibilitychange', onVisible)
    let resumeHandle: { remove: () => Promise<void> } | undefined
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('resume', () => { void syncNow() }).then((handle) => { resumeHandle = handle })
    }
    return () => {
      stopRealtime()
      window.clearInterval(poll)
      document.removeEventListener('visibilitychange', onVisible)
      void resumeHandle?.remove()
    }
  }, [session?.user.id, session?.user.role, syncNow, setCustomers])

  useEffect(() => {
    if (themePreference !== 'system') return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const updateTheme = (): void => setSystemDark(query.matches)
    updateTheme()
    query.addEventListener('change', updateTheme)
    return () => query.removeEventListener('change', updateTheme)
  }, [themePreference])

  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (themeColor) themeColor.content = dark ? '#142033' : '#ffffff'
    if (platform === 'android') {
      void SystemInsets.setNavigationBarStyle({ dark }).catch(() => undefined)
    }
  }, [dark, platform])

  useEffect(() => {
    const root = document.documentElement
    if (tab !== 'cart') {
      root.style.removeProperty('--cart-summary-height')
      return
    }
    const summary = document.querySelector<HTMLElement>('.cart-sticky-summary')
    if (!summary) return
    const updateHeight = (): void => root.style.setProperty('--cart-summary-height', `${summary.getBoundingClientRect().height}px`)
    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(summary)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--cart-summary-height')
    }
  }, [tab, cartLineCount, settings.show_prices_to_dealers, settings.vat_pct])

  useEffect(() => {
    let handle: { remove: () => Promise<void> } | undefined
    const goBack = (exitAtHome: boolean): void => {
      if (backInterceptRef.current) {
        backInterceptRef.current()
        return
      }
      if (copySheetOpenRef.current) {
        copySheetOpenRef.current = false
        setCopySheetOpen(false)
        return
      }
      const current = useApp.getState()
      if (current.sheet) current.setSheet(null)
      else if (current.tab !== 'home') current.setTab('home')
      else if (exitAtHome && platform === 'android') void CapacitorApp.exitApp()
    }
    if (platform === 'android') {
      void CapacitorApp.addListener('backButton', () => goBack(true)).then((listener) => { handle = listener })
      return () => { void handle?.remove() }
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') goBack(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [platform])

  useEffect(() => {
    if (sheet !== 'detail' && copySheetOpenRef.current) {
      copySheetOpenRef.current = false
      setCopySheetOpen(false)
    }
  }, [sheet])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => showToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast, showToast])

  const switchLoginMode = (mode: 'login' | 'register'): void => {
    setLoginMode(mode)
    setLoginError('')
    setLoginNotice('')
    setLoginFieldError(null)
    setPassword('')
    setPassword2('')
    setShowPassword(false)
    document.querySelector('.login-screen')?.scrollTo({ top: 0 })
  }

  const onLogin = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    setLoginError('')
    setLoginNotice('')
    const registering = loginMode === 'register'
    const invalid: [boolean, NonNullable<typeof loginFieldError>, string][] = [
      [registering ? loginName.trim().length < 3 : !loginName.trim(), 'username', 'username'],
      [registering && companyName.trim().length < 2, 'company', 'company-name'],
      [registering && regPhone.replace(/\D/g, '').length < 10, 'phone', 'reg-phone'],
      [registering && !!regEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(regEmail.trim()), 'email', 'reg-email'],
      [registering ? password.length < 6 : !password, 'password', 'password'],
      [registering && password !== password2, 'password2', 'password2']
    ]
    const failed = invalid.find(([bad]) => bad)
    if (failed) {
      setLoginFieldError(failed[1])
      document.getElementById(failed[2])?.focus()
      return
    }
    setLoginFieldError(null)
    setLoginBusy(true)
    try {
      if (registering) {
        await signUp({ username: loginName, companyName, displayName, phone: regPhone, email: regEmail, password })
        switchLoginMode('login')
        setCompanyName('')
        setDisplayName('')
        setRegPhone('')
        setRegEmail('')
        setLoginNotice('Kaydınız alındı. Bir yönetici bayi hesabınızı onayladığında giriş yapabilirsiniz.')
        return
      }
      const signedIn = await signIn(loginName.trim(), password)
      setActivitySession(signedIn.user.id)
      logActivity({ kind: 'login' })
      setSession(signedIn)
      setSettings(await loadSettings())
      setPassword('')
      setTab('home')
    } catch (error) {
      setLoginError(userFacingError(error))
    } finally {
      setLoginBusy(false)
    }
  }

  const onLogout = async (): Promise<void> => {
    let failed = false
    try {
      await flushActivity()
    } catch {
      failed = true
    }
    setActivitySession(null)
    try {
      await signOut()
    } catch {
      failed = true
    } finally {
      setActivitySession(null)
      setSession(null)
      setProducts([])
      setCustomers([])
      clearCart()
      setTab('home')
      if (failed) showToast('Oturum kapatıldı ancak bazı işlemler tamamlanamadı.')
    }
  }

  const onDeleteAccount = async (): Promise<void> => {
    await flushActivity().catch(() => undefined)
    await deleteMyAccount()
    setActivitySession(null)
    setSession(null)
    setProducts([])
    setCustomers([])
    clearCart()
    setTab('home')
    setLoginName('')
    setLoginNotice('Hesabınız silindi.')
  }

  const changeThemePreference = (preference: ThemePreference): void => {
    if (preference === 'system') setSystemDark(window.matchMedia('(prefers-color-scheme: dark)').matches)
    setThemePreference(preference)
  }

  const bootOverlay = bootOverlayStage !== 'hidden' && (
    <div className={`boot-overlay${bootOverlayStage === 'fading' ? ' is-fading' : ''}`} role="status" aria-label="Yamansa Rulman B2B açılıyor">
      <div className="boot-brand">
        <GlobeScene size={globeSize} />
        <img className="boot-logo" src={logo} alt="" />
      </div>
    </div>
  )

  if (requiredUpdate) return (
    <>
      <main className={`required-update${dark ? ' dark' : ''}`}>
        <img className="login-mark" src={mark} alt="Yamansa Rulman" />
        <h1>Güncelleme gerekli</h1>
        <p>Uygulamayı kullanmaya devam etmek için {requiredUpdate.version} sürümünü yükleyin.</p>
        <button className="button primary wide" onClick={() => {
          if (requiredUpdate.platform === 'ios') external('https://apps.apple.com/tr/app/yamansa-rulman-b2b/id6832507420')
          else external(requiredUpdate.url ?? androidReleasesPage())
        }}>
          {requiredUpdate.platform === 'ios' ? 'App Store’u aç' : 'APK güncellemesini indir'}
        </button>
      </main>
      {bootOverlay}
    </>
  )
  if (!session) {
    const registering = loginMode === 'register'
    return (
      <>
        <main className={`login-screen${dark ? ' dark' : ''}`} data-mode={loginMode}>
          <header className="login-hero">
            <img className="login-logo" src={logo} alt="Yamansa Rulman" />
            <p className="login-hero-eyebrow">B2B BAYİ UYGULAMASI</p>
            <p className="login-hero-tagline">Stok, fiyat ve sipariş tek uygulamada.</p>
          </header>
          <section className="login-card">
            <div className="login-tabs" role="tablist" aria-label="Hesap">
              {(['login', 'register'] as const).map((mode) => (
                <button key={mode} type="button" role="tab" id={`login-tab-${mode}`} aria-selected={loginMode === mode} aria-controls="login-panel" className={loginMode === mode ? 'active' : ''} onClick={() => { if (loginMode !== mode) switchLoginMode(mode) }}>
                  {mode === 'login' ? 'Giriş yap' : 'Kayıt ol'}
                </button>
              ))}
            </div>
            <div id="login-panel" role="tabpanel" aria-labelledby={`login-tab-${loginMode}`}>
              <h1>{registering ? 'Bayi hesabı oluşturun' : 'Hoş geldiniz'}</h1>
              {registering
                ? <ol className="login-steps" aria-label="Kayıt adımları">
                    <li><span>1</span>Kayıt olun</li>
                    <li><span>2</span>Yönetici onaylar</li>
                    <li><span>3</span>Giriş yapın</li>
                  </ol>
                : <p className="login-lead">Bayi hesabınızla giriş yapın.</p>}
              <form className="login-form" noValidate onSubmit={(event) => void onLogin(event)}>
                <LoginField id="username" label="Kullanıcı adı" icon={<UserRound size={19} aria-hidden />} error={loginFieldError === 'username' ? (registering ? 'Kullanıcı adı en az 3 karakter olmalı' : 'Kullanıcı adınızı yazın') : ''}>
                  <input
                    id="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder={registering ? 'Örn. yilmazrulman' : undefined}
                    aria-invalid={loginFieldError === 'username'}
                    aria-describedby={loginFieldError === 'username' ? 'username-error' : undefined}
                    value={loginName}
                    onChange={(event) => { setLoginName(event.target.value); setLoginError(''); setLoginFieldError(null) }}
                    onKeyDown={focusOnEnter(registering ? 'company-name' : 'password')}
                  />
                </LoginField>
                {registering && (
                  <>
                    <LoginField id="company-name" label="İşletme adı" icon={<Building2 size={19} aria-hidden />} error={loginFieldError === 'company' ? 'İşletme adını yazın' : ''}>
                      <input
                        id="company-name"
                        autoComplete="organization"
                        autoCapitalize="words"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        maxLength={120}
                        placeholder="Firma veya dükkân adı"
                        aria-invalid={loginFieldError === 'company'}
                        aria-describedby={loginFieldError === 'company' ? 'company-name-error' : undefined}
                        value={companyName}
                        onChange={(event) => { setCompanyName(event.target.value); setLoginError(''); setLoginFieldError(null) }}
                        onKeyDown={focusOnEnter('display-name')}
                      />
                    </LoginField>
                    <LoginField id="display-name" label="Ad Soyad" optional icon={<IdCard size={19} aria-hidden />}>
                      <input
                        id="display-name"
                        autoComplete="name"
                        autoCapitalize="words"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        maxLength={80}
                        value={displayName}
                        onChange={(event) => { setDisplayName(event.target.value); setLoginError('') }}
                        onKeyDown={focusOnEnter('reg-phone')}
                      />
                    </LoginField>
                    <LoginField id="reg-phone" label="Telefon" icon={<Phone size={19} aria-hidden />} error={loginFieldError === 'phone' ? 'Geçerli bir telefon numarası yazın (en az 10 rakam)' : ''}>
                      <input
                        id="reg-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        maxLength={40}
                        placeholder="05xx xxx xx xx"
                        aria-invalid={loginFieldError === 'phone'}
                        aria-describedby={loginFieldError === 'phone' ? 'reg-phone-error' : undefined}
                        value={regPhone}
                        onChange={(event) => { setRegPhone(event.target.value); setLoginError(''); setLoginFieldError(null) }}
                        onKeyDown={focusOnEnter('reg-email')}
                      />
                    </LoginField>
                    <LoginField id="reg-email" label="E-posta" optional icon={<Mail size={19} aria-hidden />} error={loginFieldError === 'email' ? 'E-posta adresi geçersiz' : ''}>
                      <input
                        id="reg-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        maxLength={120}
                        aria-invalid={loginFieldError === 'email'}
                        aria-describedby={loginFieldError === 'email' ? 'reg-email-error' : undefined}
                        value={regEmail}
                        onChange={(event) => { setRegEmail(event.target.value); setLoginError(''); setLoginFieldError(null) }}
                        onKeyDown={focusOnEnter('password')}
                      />
                    </LoginField>
                  </>
                )}
                <LoginField
                  id="password"
                  label="Şifre"
                  icon={<Lock size={19} aria-hidden />}
                  error={loginFieldError === 'password' ? (registering ? 'Şifre en az 6 karakter olmalı' : 'Şifrenizi yazın') : ''}
                  action={<button type="button" className="login-field-action" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>}
                >
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={registering ? 'new-password' : 'current-password'}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint={registering ? 'next' : 'go'}
                    aria-invalid={loginFieldError === 'password'}
                    placeholder={registering ? 'En az 6 karakter' : undefined}
                    aria-describedby={loginFieldError === 'password' ? 'password-error' : undefined}
                    value={password}
                    onChange={(event) => { setPassword(event.target.value); setLoginError(''); setLoginFieldError(null) }}
                    onKeyDown={registering ? focusOnEnter('password2') : undefined}
                  />
                </LoginField>
                {registering && (
                  <LoginField
                    id="password2"
                    label="Şifre (tekrar)"
                    icon={<Lock size={19} aria-hidden />}
                    error={loginFieldError === 'password2' ? 'Şifreler birbiriyle eşleşmiyor' : ''}
                    action={password2.length >= 6 && password2 === password ? <span className="login-field-ok" role="img" aria-label="Şifreler eşleşiyor"><Check size={18} /></span> : undefined}
                  >
                    <input
                      id="password2"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      aria-invalid={loginFieldError === 'password2'}
                      aria-describedby={loginFieldError === 'password2' ? 'password2-error' : undefined}
                      value={password2}
                      onChange={(event) => { setPassword2(event.target.value); setLoginError(''); setLoginFieldError(null) }}
                    />
                  </LoginField>
                )}
                {loginError && <p className="login-banner error" role="alert"><CircleAlert size={18} aria-hidden /><span>{loginError}</span></p>}
                {loginNotice && !loginError && <p className="login-banner success" role="status"><CircleCheck size={18} aria-hidden /><span>{loginNotice}</span></p>}
                {!online && <p className="login-banner offline" role="status"><WifiOff size={18} aria-hidden /><span>{registering ? 'Kayıt olmak' : 'Giriş yapmak'} için internet bağlantısı gerekir.</span></p>}
                <button className="button primary wide login-submit" type="submit" disabled={loginBusy || !online}>
                  {loginBusy ? <span className="login-spinner" aria-hidden /> : registering ? <UserPlus size={19} aria-hidden /> : <LogIn size={19} aria-hidden />}
                  {registering ? (loginBusy ? 'Kaydediliyor…' : 'Kayıt ol') : (loginBusy ? 'Giriş yapılıyor…' : 'Giriş yap')}
                </button>
              </form>
              {!registering && (
                <p className="login-switch">
                  Hesabınız yok mu?
                  <button type="button" onClick={() => switchLoginMode('register')}>Kayıt ol</button>
                </p>
              )}
            </div>
            <footer className="login-help">
              <span>{registering ? 'Yardım mı lazım?' : 'Şifrenizi mi unuttunuz? Bize ulaşın.'}</span>
              <div>
                <button type="button" onClick={() => external(`tel:+${SUPPORT_CONTACTS[0].phone.replace(/\D/g, '')}`)}><Phone size={16} aria-hidden />Bizi arayın</button>
                <button type="button" className="whatsapp" onClick={() => external(`https://wa.me/${SUPPORT_CONTACTS[0].phone.replace(/\D/g, '')}`)}><WhatsAppIcon />WhatsApp</button>
              </div>
              <small>Sürüm {APP_VERSION}</small>
            </footer>
          </section>
        </main>
        {bootOverlay}
      </>
    )
  }

  return (
    <>
      <div className={`app-shell${dark ? ' dark' : ''}`} data-theme={dark ? 'dark' : 'light'} data-tab={tab} data-cart-summary={cartLineCount > 0 ? 'true' : 'false'}>
        <header className="app-header">
          <div className="brand-lockup">
            <img src={mark} alt="" />
            <div><strong>{settings.company_name}</strong><span>B2B Uygulaması</span></div>
          </div>
          {!online && <div className="connection-chip" role="status"><WifiOff size={15} /><span>Çevrimdışı</span></div>}
        </header>
        <main className="main-content" key={tab}>
          {tab === 'home' && <HomePage session={session} settings={settings} openOrders={homeOpenOrders} products={products} catalogStatus={homeCatalogStatus} onRetryCatalog={() => void syncNow()} onNavigate={setTab} onToast={showToast} />}
          {tab === 'products' && <ProductsPage entries={searchIndex} variantIndex={productVariants} settings={settings} session={session} loading={syncBusy && products.length === 0} onToast={showToast} />}
          {tab === 'cart' && <CartPage session={session} settings={settings} customers={customers} products={products} online={online} onToast={showToast} onOrderCreated={() => setOrderRefresh((n) => n + 1)} onViewOrders={() => setTab('orders')} />}
          {tab === 'orders' && <OrdersPage settings={settings} refreshKey={orderRefresh} selectedOrderId={selectedOrderId} onSelectOrder={(id) => { setSelectedOrderId(id); setSheet('order') }} onRefresh={() => setOrderRefresh((n) => n + 1)} onLoaded={onOrdersLoaded} />}
          {tab === 'account' && <AccountPage session={session} online={online} onLogout={() => void onLogout()} onDeleteAccount={onDeleteAccount} backInterceptRef={backInterceptRef} themePreference={themePreference} onThemeChange={changeThemePreference} />}
        </main>
        <BottomTabs tab={tab} setTab={setTab} cartLineCount={cartLineCount} />
        {sheet === 'filters' && <FilterSheet
          entries={searchIndex}
          initialBrands={state.catalogBrands}
          initialDimensions={state.catalogDimensions}
          onApply={state.setCatalogFilters}
          onClose={() => setSheet(null)}
        />}
        {sheet === 'detail' && selectedProduct && <ProductDetail
          product={selectedProduct}
          variantIndex={productVariants}
          settings={settings}
          session={session}
          copySheetOpen={copySheetOpen}
          onCopySheetOpenChange={(open) => {
            copySheetOpenRef.current = open
            setCopySheetOpen(open)
          }}
          onClose={() => {
            copySheetOpenRef.current = false
            setCopySheetOpen(false)
            setSheet(null)
          }}
          onToast={showToast}
        />}
        {sheet === 'order' && selectedOrderId !== null && <OrderDetail id={selectedOrderId} settings={settings} onClose={() => setSheet(null)} onRefresh={() => setOrderRefresh((n) => n + 1)} onToast={showToast} />}
        {sheet === 'update' && update && <UpdateSheet update={update} onClose={() => setSheet(null)} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
      {bootOverlay}
    </>
  )
}

function BottomTabs({ tab, setTab, cartLineCount }: { tab: Tab; setTab: (tab: Tab) => void; cartLineCount: number }): ReactNode {
  const [cartPulsing, setCartPulsing] = useState(false)
  const pulseFrame = useRef<number | null>(null)
  const pulseTimeout = useRef<number | null>(null)
  useEffect(() => {
    const pulseCartBadge = (): void => {
      if (pulseFrame.current !== null) window.cancelAnimationFrame(pulseFrame.current)
      if (pulseTimeout.current !== null) window.clearTimeout(pulseTimeout.current)
      setCartPulsing(false)
      pulseFrame.current = window.requestAnimationFrame(() => {
        pulseFrame.current = null
        setCartPulsing(true)
        pulseTimeout.current = window.setTimeout(() => {
          pulseTimeout.current = null
          setCartPulsing(false)
        }, 320)
      })
    }
    window.addEventListener(CART_ADDED_EVENT, pulseCartBadge)
    return () => {
      window.removeEventListener(CART_ADDED_EVENT, pulseCartBadge)
      if (pulseFrame.current !== null) window.cancelAnimationFrame(pulseFrame.current)
      if (pulseTimeout.current !== null) window.clearTimeout(pulseTimeout.current)
    }
  }, [])
  const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Ana Sayfa', icon: Home },
    { id: 'products', label: 'Ürünler', icon: PackageSearch },
    { id: 'cart', label: 'Sepet', icon: ShoppingCart },
    { id: 'orders', label: 'Siparişler', icon: ClipboardList },
    { id: 'account', label: 'Hesap', icon: UserRound }
  ]
  return (
    <nav className="bottom-tabs" aria-label="Ana menü">
      {tabs.map(({ id, label, icon: Icon }) => (
        <button type="button" key={id} className={tab === id ? 'tab active' : 'tab'} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} aria-label={id === 'cart' && cartLineCount > 0 ? `${label}, ${cartLineCount} ürün` : label}>
          <span className="tab-icon"><Icon size={21} aria-hidden />{id === 'cart' && cartLineCount > 0 && <span className={`tab-badge${cartPulsing ? ' is-pulsing' : ''}`}>{cartLineCount > 99 ? '99+' : cartLineCount}</span>}</span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

function HomePage({ session, settings, openOrders, products, catalogStatus, onRetryCatalog, onNavigate, onToast }: {
  session: Session; settings: Settings; openOrders: number | null; products: Product[]; catalogStatus: 'loading' | 'ready' | 'error'; onRetryCatalog: () => void; onNavigate: (tab: Tab) => void; onToast: (message: string) => void
}): ReactNode {
  const openContact = (url: string): void => {
    external(url, onToast)
  }
  const openCount = openOrders ?? 0
  const customerName = session.customer?.name ?? settings.company_name
  const greetingName = session.user.display_name || session.user.username
  const showCompany = normalize(customerName) !== normalize(greetingName) && normalize(customerName) !== normalize('Yamansa Rulman')
  const catalogLoading = products.length === 0 && catalogStatus === 'loading'
  const catalogError = products.length === 0 && catalogStatus === 'error'
  const cartCount = useCart((state) => state.lines.length)
  const openSearch = (query: string): void => {
    if (!query.trim()) return onNavigate('products')
    const app = useApp.getState()
    app.setCatalogFilters([], { dMin: null, dMax: null, DMin: null, DMax: null, bMin: null, bMax: null })
    app.setCatalogQuery(query)
    onNavigate('products')
  }
  const openBrand = (brands: string[]): void => {
    const app = useApp.getState()
    app.setCatalogFilters(brands, { dMin: null, dMax: null, DMin: null, DMax: null, bMin: null, bMax: null })
    app.setCatalogQuery('')
    onNavigate('products')
  }
  const openProducts = (): void => {
    if (catalogError) onRetryCatalog()
    else onNavigate('products')
  }
  return (
    <div className="page home-page">
      <section className="home-hero">
        <div className="home-hero-head">
          <img className="home-hero-logo" src={mark} alt="" aria-hidden="true" />
          <div>
            <p className="eyebrow">{session.user.role === 'admin' ? 'YÖNETİM PANELİ' : 'BAYİ PANELİ'}</p>
            <h1>Merhaba, <em>{greetingName}</em></h1>
            {showCompany && <p className="home-hero-company">{customerName}</p>}
          </div>
        </div>
        <div className="home-hero-actions">
          <button className="home-hero-search" onClick={() => onNavigate('products')}><Search size={18} aria-hidden="true" /><span>Ürün kodu veya ölçü ara</span></button>
          <button className="home-hero-cart" onClick={() => onNavigate('cart')} aria-label={`Sepet, ${cartCount} kalem`}><ShoppingCart size={20} aria-hidden="true" />{cartCount > 0 && <span>{cartCount}</span>}</button>
        </div>
      </section>
      <Showcase settings={settings} onSearch={openSearch} />
      <HomeBrands products={products} onOpen={openBrand} />
      <CampaignProducts settings={settings} session={session} products={products} onToast={onToast} />
      <div className="summary-grid">
        <button className="summary-card" onClick={openProducts}>
          <span className="summary-icon"><Package size={20} /></span>
          {catalogLoading ? <span className="summary-value summary-skeleton" aria-label="Ürünler yükleniyor" /> : <span className="summary-value">{catalogError ? '—' : num(products.length)}</span>}
          <span className="summary-label">Toplam ürün</span>
          {catalogError && <span className="summary-retry">Yenile</span>}
        </button>
        <button className="summary-card" onClick={openProducts}>
          <span className="summary-icon"><Box size={20} /></span>
          {catalogLoading ? <span className="summary-value summary-skeleton" aria-label="Ürünler yükleniyor" /> : <span className="summary-value">{catalogError ? '—' : num(products.filter((product) => product.stock > 0).length)}</span>}
          <span className="summary-label">Stokta olan</span>
          {catalogError && <span className="summary-retry">Yenile</span>}
        </button>
        <button className="summary-card" onClick={() => onNavigate('orders')}>
          <span className="summary-icon"><ClipboardList size={20} /></span>
          <span className="summary-value">{openOrders === null ? '—' : num(openCount)}</span>
          <span className="summary-label">Açık sipariş</span>
        </button>
        <button className="summary-card" onClick={() => onNavigate('cart')}>
          <span className="summary-icon"><ShoppingCart size={20} /></span>
          <span className="summary-value">{cartCount}</span>
          <span className="summary-label">Sepetteki kalem</span>
        </button>
      </div>
      <nav className="quick-actions" aria-label="Hızlı işlemler">
        <button onClick={() => onNavigate('products')}><Search size={17} /> Ürün ara</button>
        <button onClick={() => onNavigate('cart')}><ShoppingCart size={17} /> Sepet</button>
        <button onClick={() => onNavigate('orders')}><ClipboardList size={17} /> Siparişler</button>
      </nav>
      <section className="contacts-section">
        <p className="eyebrow">DESTEK</p>
        <h2>Bize ulaşın</h2>
        <p className="contacts-lead">Sipariş, stok ve fiyat sorularınız için WhatsApp'tan yazın veya doğrudan arayın.</p>
        <div className="contact-list">
          {SUPPORT_CONTACTS.map((contact) => {
            const digits = contact.phone.replace(/\D/g, '')
            return (
              <div className="contact-card" key={contact.phone}>
                <div className="contact-avatar">{contact.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div>
                <div className="contact-info"><strong>{contact.name}</strong><span>{contact.phone}</span></div>
                <button className="round-action whatsapp" onClick={() => openContact(`https://wa.me/${digits}`)} aria-label={`${contact.name} ile WhatsApp'tan yaz`}><WhatsAppIcon /></button>
                <button className="round-action phone" onClick={() => openContact(`tel:+${digits}`)} aria-label={`${contact.name} numarasını ara`}><Phone size={22} /></button>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Showcase({ settings, onSearch }: { settings: Settings; onSearch: (query: string) => void }): ReactNode {
  const hero = settings.showcase?.hero
  const tiles = (settings.showcase?.tiles ?? []).filter(bannerVisible).slice(0, 2)
  if (!bannerVisible(hero) && tiles.length === 0) return null
  const banner = (item: ShowcaseBanner, kind: 'hero' | 'tile', key: number): ReactNode => {
    const more = kind === 'hero' ? 'Ürünleri gör' : 'İncele'
    return <button key={key} type="button" className={`showcase-banner ${kind}${kind === 'tile' && key === 1 ? ' warm' : ''}${item.image ? '' : ' bare'}`} onClick={() => onSearch(item.query)}>
      {item.image && <span className="showcase-art"><img src={item.image} alt="" loading="lazy" draggable={false} onError={(event) => { event.currentTarget.parentElement!.hidden = true }} /></span>}
      <span className="showcase-copy">
        {item.label && <small>{item.label}</small>}
        {item.title && <strong>{item.title}</strong>}
        {item.text && <span>{item.text}</span>}
        <i>{more} <ChevronRight size={14} aria-hidden="true" /></i>
      </span>
      {kind === 'hero' && item.badge && <b className="showcase-badge">{item.badge}</b>}
    </button>
  }
  return <section className="showcase" aria-label="Vitrin">
    {bannerVisible(hero) && banner(hero, 'hero', -1)}
    {tiles.length > 0 && <div className={`showcase-tiles${tiles.length === 1 ? ' single' : ''}`}>{tiles.map((tile, index) => banner(tile, 'tile', index))}</div>}
  </section>
}

/** The makers with the most products in stock, as logo tiles that open the catalog filtered to that maker. */
function HomeBrands({ products, onOpen }: { products: Product[]; onOpen: (brands: string[]) => void }): ReactNode {
  const [all, setAll] = useState(false)
  const brands = useMemo(() => {
    const groups = new Map<string, { base: string; src: string; names: Set<string>; stock: number }>()
    for (const product of products) {
      if (!product.active || product.stock <= 0 || !product.brand) continue
      const { base } = brandOrigin(product.brand)
      const logo = brandLogo(base)
      if (!logo || logo.flag) continue
      const group = groups.get(logo.src) ?? { base, src: logo.src, names: new Set<string>(), stock: 0 }
      group.names.add(normalize(base))
      group.stock += 1
      groups.set(logo.src, group)
    }
    return [...groups.values()].sort((a, b) => b.stock - a.stock)
  }, [products])
  if (brands.length < 4) return null
  return <section className="home-brands" aria-labelledby="home-brands-title">
    <header>
      <h2 id="home-brands-title">Markalar</h2>
      {brands.length > 8 && <button type="button" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Daha az göster' : `Tümü (${brands.length})`}</button>}
    </header>
    <div className="home-brands-grid">
      {(all ? brands : brands.slice(0, 8)).map((brand) => <button key={brand.src} type="button" onClick={() => onOpen([...brand.names])} aria-label={`${brand.base} ürünleri`}><img src={brand.src} alt="" loading="lazy" draggable={false} /></button>)}
    </div>
  </section>
}

function CampaignProducts({ settings, session, products, onToast }: { settings: Settings; session: Session; products: Product[]; onToast: (message: string) => void }): ReactNode {
  const setSheet = useApp((state) => state.setSheet)
  const setSelectedProduct = useApp((state) => state.setSelectedProduct)
  const key = (settings.showcase?.skus ?? []).join('\n')
  const campaign = useMemo(() => {
    const wanted = key ? key.split('\n') : []
    if (wanted.length === 0) return []
    const order = new Map(wanted.map((sku, index) => [normalize(sku), index]))
    const exact = new Set(wanted.map((sku) => sku.toLocaleUpperCase('tr')))
    const rank = (product: Product): number => (exact.has(product.sku.toLocaleUpperCase('tr')) ? 0 : 2) + (product.stock > 0 ? 0 : 1)
    const seen = new Set<string>()
    return products
      .filter((product) => product.active && order.has(normalize(product.sku)))
      .sort((a, b) => (order.get(normalize(a.sku)) ?? 0) - (order.get(normalize(b.sku)) ?? 0) || rank(a) - rank(b))
      .filter((product) => !seen.has(normalize(product.sku)) && !!seen.add(normalize(product.sku)))
  }, [key, products])
  if (campaign.length === 0) return null
  const showPrices = settings.show_prices_to_dealers !== false || hasPerm(session.user, 'prices')
  return <section className="campaign" aria-labelledby="campaign-title">
    <h2 id="campaign-title">Kampanyalı ürünler</h2>
    <div className="campaign-rail">
      {campaign.map((product) => {
        const price = showPrices ? product.price : null
        const list = product.list_price
        const off = price != null && price > 0 && list != null && list > price && product.price_source !== 'auto' ? Math.round((1 - price / list) * 100) : 0
        const inStock = product.stock > 0
        return <article key={product.id} className="campaign-card">
          <button type="button" className="campaign-main" onClick={() => { setSelectedProduct(product); setSheet('detail') }} aria-label={`${product.sku} ürün ayrıntıları`}>
            {off > 0 && <span className="campaign-off">%{off} indirim</span>}
            <ProductPhoto src={product.image} className="campaign-photo" />
            <span className="campaign-top"><BrandMark brand={product.brand} empty="—" /><small className={inStock ? '' : 'out'}>{inStock ? 'Stokta' : 'Stokta yok'}</small></span>
            <strong className="product-sku">{product.sku}</strong>
            {showPrices && <span className="campaign-price">{off > 0 && <s>{money(list, product.currency)}</s>}<b>{displayPrice(price, product.currency)}</b></span>}
          </button>
          <ProductAddButton variant="button" product={product} qty={Math.max(1, product.min_order)} onToast={onToast} />
        </article>
      })}
    </div>
  </section>
}

function WhatsAppIcon(): ReactNode {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
}

function ProductsPage({ entries, variantIndex, settings, session, loading, onToast }: {
  entries: SearchEntry[]; variantIndex: Map<string, Product[]>; settings: Settings; session: Session; loading: boolean; onToast: (message: string) => void
}): ReactNode {
  const setSheet = useApp((state) => state.setSheet)
  const setSelectedProduct = useApp((state) => state.setSelectedProduct)
  const selectedBrands = useApp((state) => state.catalogBrands)
  const dims = useApp((state) => state.catalogDimensions)
  const [query, setQuery] = useState(() => useApp.getState().catalogQuery)
  useEffect(() => { useApp.getState().setCatalogQuery('') }, [])
  const [inStock, setInStock] = useState(false)
  const [view, setView] = useState<'table' | 'card'>(() => {
    try { return localStorage.getItem('yb2b.productView') === 'card' ? 'card' : 'table' } catch { return 'table' }
  })
  const [sort, setSort] = useState<{ key: 'sku' | 'brand' | 'stock' | 'price'; direction: 'asc' | 'desc' } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const searchResult = useMemo(() => {
    const start = performance.now()
    const matches = searchProducts(entries, query, { inStock, brands: new Set(selectedBrands), dimensions: dims })
    return { matches, elapsed: performance.now() - start }
  }, [entries, query, inStock, selectedBrands, dims])
  useEffect(() => {
    scheduleActivitySearch(query)
    return cancelActivitySearch
  }, [query])
  const results = useMemo(() => {
    // With nothing typed there is no relevance to rank by: the fullest shelves come first.
    if (!sort) return query.trim() ? searchResult.matches : [...searchResult.matches].sort((a, b) => b.stock - a.stock)
    const direction = sort.direction === 'asc' ? 1 : -1
    return [...searchResult.matches].sort((a, b) => {
      const left = a[sort.key]
      const right = b[sort.key]
      const comparison = sort.key === 'sku' || sort.key === 'brand'
        ? String(left ?? '').localeCompare(String(right ?? ''), 'tr', { numeric: true, sensitivity: 'base' })
        : Number(left ?? 0) - Number(right ?? 0)
      return comparison * direction
    })
  }, [searchResult.matches, sort, query])
  const searchMs = searchResult.elapsed
  const getItemKey = useCallback((index: number) => results[index].id, [results])
  const virtualizer = useVirtualizer({
    count: results.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => view === 'table' ? 66 : 210,
    getItemKey,
    overscan: Capacitor.getPlatform() === 'ios' ? 10 : 5
  })
  const showPrices = settings.show_prices_to_dealers !== false || hasPerm(session.user, 'prices')
  const canShelf = hasPerm(session.user, 'shelf')
  const activeFilters = selectedBrands.length + (inStock ? 1 : 0) + Object.values(dims).filter((value) => value !== null).length
  const cycleSort = (key: 'sku' | 'brand' | 'stock' | 'price'): void => setSort((current) => current?.key !== key ? { key, direction: 'asc' } : current.direction === 'asc' ? { key, direction: 'desc' } : null)
  const setProductView = (next: 'table' | 'card'): void => {
    setView(next)
    virtualizer.measure()
    try { localStorage.setItem('yb2b.productView', next) } catch { /* Storage may be unavailable in private browsing. */ }
    scrollRef.current?.scrollTo({ top: 0 })
  }
  const onOpen = (product: Product): void => {
    logActivity({ kind: 'product_view', product_id: product.id, sku: product.sku, brand: product.brand })
    setSelectedProduct(product)
    setSheet('detail')
  }
  const column = (key: 'sku' | 'brand' | 'stock' | 'price', label: string, className: string): ReactNode => {
    const current = sort?.key === key ? sort.direction : null
    const Icon = current === 'asc' ? ArrowUp : current === 'desc' ? ArrowDown : ArrowUpDown
    return <div role="columnheader" aria-sort={current === 'asc' ? 'ascending' : current === 'desc' ? 'descending' : 'none'} className={`table-head-cell ${className}`}><button type="button" onClick={() => cycleSort(key)}>{label}<Icon size={12} aria-hidden /></button></div>
  }
  return (
    <div className="page products-page">
      <div className="page-heading"><div><p className="eyebrow">KATALOG</p><h1>Ürünler</h1></div><div className="catalog-heading-actions"><div className="view-toggle" role="group" aria-label="Ürün görünümü"><button className={view === 'table' ? 'active' : ''} onClick={() => setProductView('table')} aria-pressed={view === 'table'}><Table2 size={16} />Tablo</button><button className={view === 'card' ? 'active' : ''} onClick={() => setProductView('card')} aria-pressed={view === 'card'}><LayoutGrid size={16} />Kart</button></div><span className="count-pill">{num(results.length)}</span></div></div>
      <div className="search-row">
        <div className="search-box"><Search size={19} aria-hidden /><input data-dismiss-on-enter enterKeyHint={Capacitor.getPlatform() === 'ios' ? 'search' : undefined} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" inputMode="text" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Kod, marka veya açıklama ara" aria-label="Ürünlerde ara" /><button aria-label="Aramayı temizle" onClick={() => setQuery('')} className="search-clear" hidden={!query}><X size={17} /></button></div>
        <button className={`filter-button${activeFilters ? ' selected' : ''}`} onClick={() => setSheet('filters')} aria-label={`Filtreler${activeFilters ? `, ${activeFilters} seçili` : ''}`}><SlidersHorizontal size={19} />{activeFilters > 0 && <span>{activeFilters}</span>}</button>
      </div>
      <label className="stock-toggle"><input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /><span className="switch" /><span>Sadece stoktakiler</span></label>
      <div className="catalog-meta" data-search-ms={searchMs.toFixed(2)}><span>{entries.length ? `${num(results.length)} ürün gösteriliyor` : 'Katalog yükleniyor'}</span><span>{canShelf ? 'Raf bilgisi açık' : ''}</span></div>
      <div className={`catalog-scroll ${view === 'table' ? 'table-view' : 'card-view'}`} ref={scrollRef} role={view === 'table' ? 'table' : undefined} aria-label="Ürün listesi">
        {view === 'table' && <div className={`catalog-table-header ${showPrices ? '' : 'no-price'} ${canShelf ? 'has-shelf' : ''}`} role="row">
          {column('sku', 'Kod', 'sku-col')}{column('brand', 'Marka', 'brand-col')}{column('stock', 'Stok', 'stock-col')}
          <div role="columnheader" className="box-col">Kutu</div>
          {showPrices && column('price', 'Fiyat', 'price-col')}
          {canShelf && <div role="columnheader" className="shelf-col">Raf</div>}
          <div role="columnheader" className="add-col" aria-label="Sepete ekle" />
          <div role="columnheader" className="desc-col">Açıklama</div>
        </div>}
        {loading && entries.length === 0 ? <div className="catalog-skeletons" aria-label="Ürünler yükleniyor">{Array.from({ length: 7 }, (_, i) => <div className="catalog-skeleton" key={i}><i /><i /><i /></div>)}</div> : results.length === 0 ? <div className="empty-state"><PackageSearch size={35} /><strong>Ürün bulunamadı</strong><span>Arama veya filtreleri değiştirebilirsiniz.</span></div> : (
          <div className={view === 'table' ? `virtual-list table-list ${showPrices ? '' : 'no-price'} ${canShelf ? 'has-shelf' : ''}` : 'virtual-list'} style={{ height: virtualizer.getTotalSize() }} role={view === 'table' ? 'rowgroup' : undefined}>
            {virtualizer.getVirtualItems().map((item) => {
              const product = results[item.index]
              return (
                view === 'table'
                  ? <ProductTableRow key={item.key} product={product} variantIndex={variantIndex} settings={settings} showPrices={showPrices} canShelf={canShelf} onOpen={() => onOpen(product)} onToast={onToast} index={item.index} start={item.start} measure={virtualizer.measureElement} />
                  : <div key={item.key} data-index={item.index} ref={virtualizer.measureElement} className="virtual-row" style={{ transform: `translateY(${item.start}px)` }}><ProductCard product={product} variantIndex={variantIndex} settings={settings} showPrices={showPrices} canShelf={canShelf} onOpen={() => onOpen(product)} onToast={onToast} /></div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

type VariantShelfRow = { variant: Product; location: ShelfBreakdownItem; index: number }

function variantShelfRows(variants: Product[]): VariantShelfRow[] {
  return variants.flatMap((variant) =>
    shelfBreakdown(variant).map((location, index) => ({ variant, location, index }))
  )
}

function shelfRowsLabel(rows: VariantShelfRow[]): string {
  return rows.map(({ variant, location }) => [
    location.shelf.trim(),
    (location.box || variant.box).trim(),
    location.qty === null ? '' : locationLabel({ shelf: '', qty: location.qty }, variant.unit)
  ].filter(Boolean).join(' · ')).filter(Boolean).join(', ')
}

function ProductTableRow({ product, variantIndex, settings, showPrices, canShelf, onOpen, onToast, index, start, measure }: {
  product: Product; variantIndex: Map<string, Product[]>; settings: Settings; showPrices: boolean; canShelf: boolean; onOpen: () => void; onToast: (message: string) => void; index: number; start: number; measure: (node: Element | null) => void
}): ReactNode {
  const variants = variantIndex.get(productVariantKey(product.sku, product.brand)) ?? []
  const locationRows = variantShelfRows([product, ...variants.filter((variant) => variant.id !== product.id)])
  const locationTitle = shelfRowsLabel(locationRows)
  const shelfNames = [...new Set(locationRows.map(({ location }) => location.shelf.trim()).filter(Boolean))]
  const stockClass = product.stock <= 0 ? 'out' : product.stock <= settings.low_stock_threshold ? 'low' : 'ok'
  const box = product.box.trim()
  const dimensions = [product.d_inner, product.d_outer, product.width]
  const price = displayPrice(product.price, product.currency)

  return <div key={product.id} ref={measure} data-index={index} role="row" tabIndex={0} aria-label={`${product.sku}, ${brandLabel(product.brand)}${box ? `, Kutu: ${box}` : ''}, ayrıntıları aç`} onClick={onOpen} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onOpen() } }} className={`catalog-table-row ${showPrices ? '' : 'no-price'} ${canShelf ? 'has-shelf' : ''} ${index % 2 === 1 ? 'is-alt' : ''}`} style={{ transform: `translateY(${start}px)` }}>
    <div role="cell" className="sku-col"><ProductPhoto src={product.image} className="table-photo" /><strong className="table-sku">{product.sku}</strong><div className="sku-subline"><BoxBadge box={box} compact />{dimensions.some((value) => value !== null) && <small>{dimensions.map((value) => value === null ? '—' : num(value)).join('×')} mm</small>}</div></div>
    <div role="cell" className="brand-col" title={product.brand}><BrandMark brand={product.brand} empty="—" /></div>
    <div role="cell" className="stock-col"><span className={`stock-badge ${stockClass}`}>{num(product.stock)}</span></div>
    <div role="cell" className="box-col">{box ? <BoxBadge box={box} /> : '—'}</div>
    {showPrices && <div role="cell" className="price-col">{product.price === 0 ? <span className="no-price-value">{price}</span> : price}</div>}
    {canShelf && <div role="cell" className="shelf-col" title={locationTitle} aria-label={locationTitle || 'Raf bilgisi yok'}>
      {shelfNames.length > 0 && <div className="shelf-summary">
        <MapPin className="shelf-summary-icon" size={12} aria-hidden="true" />
        <span className="shelf-summary-text">
          {shelfNames.map((shelf, index) => <span key={`${shelf}-${index}`}>
            {index > 0 && <span className="shelf-summary-separator" aria-hidden="true"> · </span>}
            {shelf}
          </span>)}
        </span>
      </div>}
    </div>}
    <div role="cell" className="add-col"><ProductAddButton variant="table" product={product} qty={Math.max(1, product.min_order)} onToast={onToast} /></div>
    <div role="cell" className="desc-col" title={product.description}>{product.description || '—'}</div>
  </div>
}

function ProductAddButton({ variant, product, qty, onToast, onAdded }: {
  variant: 'table' | 'button'; product: Product; qty: number; onToast: (message: string) => void; onAdded?: () => void
}): ReactNode {
  const addToCart = useCart((cartState) => cartState.add)
  const cartLine = useCart((cartState) => cartState.lines.find((line) => line.product_id === product.id))
  const [pulsing, setPulsing] = useState(false)
  const pulseFrame = useRef<number | null>(null)
  const pulseTimeout = useRef<number | null>(null)
  useEffect(() => () => {
    if (pulseFrame.current !== null) window.cancelAnimationFrame(pulseFrame.current)
    if (pulseTimeout.current !== null) window.clearTimeout(pulseTimeout.current)
  }, [])

  const add = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation()
    if (product.price == null) {
      onToast('Bu ürünün fiyatı gizli.')
      return
    }
    if (product.price <= 0) {
      onToast('Bu ürünün fiyatı girilmemiş. Fiyat için lütfen bizi arayın.')
      return
    }
    const minimum = Math.max(1, product.min_order)
    const amount = cartLine !== undefined || variant === 'table' ? minimum : Math.max(minimum, Math.floor(qty))
    addToCart({ ...product, min_order: minimum }, amount)
    logActivity({ kind: 'cart_add', product_id: product.id, sku: product.sku, brand: product.brand, qty: amount })
    onToast(`${product.sku} sepete eklendi (${amount} adet)`)
    window.dispatchEvent(new Event(CART_ADDED_EVENT))
    if (pulseFrame.current !== null) window.cancelAnimationFrame(pulseFrame.current)
    if (pulseTimeout.current !== null) window.clearTimeout(pulseTimeout.current)
    setPulsing(false)
    pulseFrame.current = window.requestAnimationFrame(() => {
      pulseFrame.current = null
      setPulsing(true)
      pulseTimeout.current = window.setTimeout(() => {
        pulseTimeout.current = null
        setPulsing(false)
      }, 320)
    })
    if (!cartLine) onAdded?.()
  }

  const buttonClass = [
    variant === 'table' ? 'cart-add-button table' : 'button add-button cart-add-button',
    cartLine ? 'is-in-cart' : '',
    pulsing ? 'is-pulsing' : ''
  ].filter(Boolean).join(' ')

  return (
    <button
      type="button"
      className={buttonClass}
      aria-label={cartLine ? `${product.sku} sepette, ${cartLine.qty} adet — bir daha ekle` : `${product.sku} sepete ekle`}
      onClick={add}
    >
      <span className="cart-add-leading">
        <span className="cart-add-icon">
          <ShoppingCart size={variant === 'table' ? 17 : 18} aria-hidden />
          {cartLine ? <Check className="cart-add-status" size={10} aria-hidden /> : <Plus className="cart-add-status" size={10} aria-hidden />}
        </span>
        {variant === 'button' && <span className="cart-add-text">{cartLine ? 'Sepette' : 'Sepete ekle'}</span>}
      </span>
      {cartLine && <span className="cart-quantity">{cartLine.qty > 99 ? '99+' : cartLine.qty}</span>}
    </button>
  )
}

function ProductCartActions({ product, onToast, onAdded }: {
  product: Product; onToast: (message: string) => void; onAdded?: () => void
}): ReactNode {
  const minimum = Math.max(1, product.min_order)
  const cartLine = useCart((cartState) => cartState.lines.find((line) => line.product_id === product.id))
  const setCartQty = useCart((cartState) => cartState.setQty)
  const [draftQty, setDraftQty] = useState(minimum)
  const qty = cartLine?.qty ?? draftQty
  const setQty = (value: number): void => {
    if (cartLine) setCartQty(product.id, value)
    else setDraftQty(value)
  }

  return (
    <>
      <QuantityStepper qty={qty} setQty={setQty} min={minimum} sku={product.sku} />
      <ProductAddButton variant="button" product={product} qty={qty} onToast={onToast} onAdded={onAdded} />
    </>
  )
}

function ProductCard({ product, variantIndex, settings, showPrices, canShelf, onOpen, onToast }: {
  product: Product; variantIndex: Map<string, Product[]>; settings: Settings; showPrices: boolean; canShelf: boolean; onOpen: () => void; onToast: (message: string) => void
}): ReactNode {
  const variants = variantIndex.get(productVariantKey(product.sku, product.brand)) ?? []
  const locationRows = variantShelfRows([product, ...variants.filter((variant) => variant.id !== product.id)])
  const locationTitle = shelfRowsLabel(locationRows)
  const shelfNames = [...new Set(locationRows.map(({ location }) => location.shelf.trim()).filter(Boolean))]
  const threshold = settings.low_stock_threshold
  const stockClass = product.stock <= 0 ? 'out' : product.stock <= threshold ? 'low' : 'ok'
  const box = product.box.trim()

  return (
    <article className="product-card">
      <button type="button" className="product-main" onClick={onOpen} aria-label={`${product.sku}, ${brandLabel(product.brand)}${box ? `, Kutu: ${box}` : ''} ürün ayrıntıları`}>
        <ProductPhoto src={product.image} className="product-photo" />
        <div className="product-topline"><strong className="product-sku">{product.sku}</strong><span className={`stock-badge ${stockClass}`}>{num(product.stock)} <small>{product.unit || 'Adet'}</small></span></div>
        <div className="product-brand"><BrandMark brand={product.brand} empty="Marka belirtilmemiş" /></div>
        {(product.d_inner !== null || product.d_outer !== null || product.width !== null) && <div className="product-dims">{num(product.d_inner)} × {num(product.d_outer)} × {num(product.width)} <small>mm</small></div>}
        {(box || (canShelf && shelfNames.length > 0)) && <div className="product-flags">
          <BoxBadge box={box} />
          {canShelf && shelfNames.length > 0 && <div className="product-shelf-summary shelf-summary" title={locationTitle} aria-label={locationTitle || 'Raf bilgisi yok'}>
            <MapPin className="shelf-summary-icon" size={12} aria-hidden="true" />
            <span className="shelf-summary-text">
              {shelfNames.map((shelf, index) => <span key={`${shelf}-${index}`}>
                {index > 0 && <span className="shelf-summary-separator" aria-hidden="true"> · </span>}
                {shelf}
              </span>)}
            </span>
          </div>}
        </div>}
        {product.description && <p className="product-description">{product.description}</p>}
        {showPrices && <strong className="product-price">{displayPrice(product.price, product.currency)}</strong>}
      </button>
      <div className="product-actions">
        <ProductCartActions product={product} onToast={onToast} />
      </div>
    </article>
  )
}

function FilterSheet({ entries, initialBrands, initialDimensions, onApply, onClose }: {
  entries: SearchEntry[]
  initialBrands: string[]
  initialDimensions: DimensionFilters
  onApply: (brands: string[], dimensions: DimensionFilters) => void
  onClose: () => void
}): ReactNode {
  const [brandQuery, setBrandQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set(initialBrands))
  const [showAllBrands, setShowAllBrands] = useState(false)
  const [ranges, setRanges] = useState({
    dMin: String(initialDimensions.dMin ?? ''),
    dMax: String(initialDimensions.dMax ?? ''),
    DMin: String(initialDimensions.DMin ?? ''),
    DMax: String(initialDimensions.DMax ?? ''),
    bMin: String(initialDimensions.bMin ?? ''),
    bMax: String(initialDimensions.bMax ?? '')
  })
  const brandCounts = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const entry of entries) {
      if (!entry.brand) continue
      const brand = counts.get(entry.brand)
      if (brand) brand.count++
      else counts.set(entry.brand, { label: brandOrigin(entry.product.brand).base, count: 1 })
    }
    return [...counts.entries()].sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label, 'tr'))
  }, [entries])
  const filteredBrands = brandCounts.filter(([key, value]) => selected.has(key) || value.label.toLocaleLowerCase('tr-TR').includes(brandQuery.toLocaleLowerCase('tr-TR')))
  const pinnedBrands = filteredBrands.filter(([key]) => selected.has(key))
  const unselectedBrands = filteredBrands.filter(([key]) => !selected.has(key))
  const visibleBrands = showAllBrands
    ? filteredBrands
    : [...pinnedBrands, ...unselectedBrands.slice(0, Math.max(0, 12 - pinnedBrands.length))]
  const hiddenBrandCount = unselectedBrands.length - (visibleBrands.length - pinnedBrands.length)
  const setProductsFilter = (): void => {
    const numValue = (value: string): number | null => {
      if (!value.trim()) return null
      const number = Number(value.replace(',', '.'))
      return Number.isFinite(number) ? number : null
    }
    const dims = { dMin: numValue(ranges.dMin), dMax: numValue(ranges.dMax), DMin: numValue(ranges.DMin), DMax: numValue(ranges.DMax), bMin: numValue(ranges.bMin), bMax: numValue(ranges.bMax) }
    onApply([...selected], dims)
    onClose()
  }
  const clear = (): void => {
    setSelected(new Set())
    setRanges({ dMin: '', dMax: '', DMin: '', DMax: '', bMin: '', bMax: '' })
    onApply([], { dMin: null, dMax: null, DMin: null, DMax: null, bMin: null, bMax: null })
    onClose()
  }
  return (
    <Sheet title="Filtreler" onClose={onClose} footer={
      <div className="sheet-actions"><button className="button secondary" onClick={clear}>Temizle</button><button className="button primary" onClick={setProductsFilter}>Sonuçları göster</button></div>
    }>
      <section className="filter-section"><h3>Marka</h3><div className="sheet-search"><Search size={16} /><input data-dismiss-on-enter enterKeyHint={Capacitor.getPlatform() === 'ios' ? 'done' : undefined} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" inputMode="text" value={brandQuery} onChange={(event) => setBrandQuery(event.target.value)} placeholder="Marka ara" aria-label="Markalarda ara" /></div>
        <div className="brand-options">{visibleBrands.map(([key, value]) => <label key={key} className="brand-option"><input type="checkbox" checked={selected.has(key)} onChange={(event) => setSelected((prev) => { const next = new Set(prev); if (event.target.checked) next.add(key); else next.delete(key); return next })} /><span>{value.label}</span><small>{num(value.count)}</small></label>)}</div>
        {(hiddenBrandCount > 0 || showAllBrands) && <button type="button" className="show-more-brands" onClick={() => setShowAllBrands((value) => !value)}>{showAllBrands ? 'Daha az göster' : `Tümünü göster (+${num(hiddenBrandCount)})`}</button>}
      </section>
      <section className="filter-section"><h3>Ölçü aralığı <small>mm</small></h3><div className="measure-grid">{([
        ['İç çap (d)', 'dMin', 'dMax'], ['Dış çap (D)', 'DMin', 'DMax'], ['Genişlik (B)', 'bMin', 'bMax']
      ] as const).map(([label, minKey, maxKey]) => <div className="range-group" key={minKey}><span>{label}</span><div className="range-inputs"><input aria-label={`${label} en az`} type="number" inputMode="decimal" placeholder="Min" value={ranges[minKey]} onChange={(event) => setRanges((prev) => ({ ...prev, [minKey]: event.target.value }))} /><input aria-label={`${label} en çok`} type="number" inputMode="decimal" placeholder="Maks" value={ranges[maxKey]} onChange={(event) => setRanges((prev) => ({ ...prev, [maxKey]: event.target.value }))} /></div></div>)}</div></section>
    </Sheet>
  )
}

function ProductDetail({ product, variantIndex, settings, session, copySheetOpen, onCopySheetOpenChange, onClose, onToast }: {
  product: Product; variantIndex: Map<string, Product[]>; settings: Settings; session: Session
  copySheetOpen: boolean; onCopySheetOpenChange: (open: boolean) => void; onClose: () => void; onToast: (message: string) => void
}): ReactNode {
  const matchedVariants = variantIndex.get(productVariantKey(product.sku, product.brand)) ?? []
  const variants = [product, ...matchedVariants.filter((variant) => variant.id !== product.id)]
  const showPrices = settings.show_prices_to_dealers !== false || hasPerm(session.user, 'prices')
  const canShelf = hasPerm(session.user, 'shelf')
  const [savedCopyColumns, setSavedCopyColumns] = useState(() => ({
    userId: session.user.id,
    columns: loadCopyColumns(session.user.id)
  }))
  useEffect(() => {
    if (savedCopyColumns.userId !== session.user.id) {
      setSavedCopyColumns({ userId: session.user.id, columns: loadCopyColumns(session.user.id) })
    }
  }, [session.user.id, savedCopyColumns.userId])
  useEffect(() => {
    if (savedCopyColumns.userId === session.user.id) saveCopyColumns(session.user.id, savedCopyColumns.columns)
  }, [savedCopyColumns, session.user.id])

  const codeInfo = useMemo(() => explainProductCode(product.sku, product.brand), [product.sku, product.brand])
  const variantLocations = variantShelfRows(variants)
  const shelfQuantities = shelfQuantitySummary(variantLocations)
  const hideShelfQuantities = shelfQuantities.hideQuantityColumn
  const availableColumns = availableCopyColumns([product], { canShelf, showPrices })
  const dimensionValues = [product.d_inner, product.d_outer, product.width]
  const hasDimensions = dimensionValues.some((value) => value !== null)
  const dimensionText = dimensionValues.map((value) => value === null ? '—' : num(value)).join(' × ')
  const copyResult = (): { html: string; text: string } => productsToClipboard([product], savedCopyColumns.columns, { canShelf, showPrices })
  const copy = async (): Promise<void> => {
    const copied = await copyToClipboard(copyResult())
    onToast(copied ? 'Ürün bilgisi kopyalandı.' : 'Kopyalanamadı. Lütfen yeniden deneyin.')
  }
  const share = async (): Promise<void> => {
    const text = copyResult().text
    if (Capacitor.isNativePlatform()) {
      try {
        await Share.share({ text })
        return
      } catch (reason) {
        const message = typeof reason === 'object' && reason !== null && 'message' in reason
          ? String(reason.message)
          : ''
        if ((reason instanceof DOMException && reason.name === 'AbortError') || /cancel/i.test(message)) return
      }
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text })
        return
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === 'AbortError') return
      }
    }
    const copied = await copyToClipboard({ text })
    onToast(copied ? 'Metin kopyalandı.' : 'Kopyalanamadı. Lütfen yeniden deneyin.')
  }
  const setCopyColumns = (columns: CopyColumn[]): void => {
    setSavedCopyColumns({
      userId: session.user.id,
      columns: [...new Set<CopyColumn>(['sku', ...columns])]
    })
  }
  const selectedCopyPreset = copyPresetFor(savedCopyColumns.columns)
  return (
    <>
    <Sheet title="Ürün bilgisi" onClose={onClose}>
      {product.image && <ProductPhoto src={product.image} className="detail-photo" />}
      <div className="detail-product-header">
        <div className="detail-heading">
          <strong className="product-sku">{product.sku}</strong>
          <div className="detail-copy-actions">
            <button className="button secondary compact" onClick={() => void copy()}><Copy size={16} /> Kopyala</button>
            <button
              className="icon-button"
              aria-label="Kopyalanacak sütunları ayarla"
              aria-haspopup="dialog"
              aria-expanded={copySheetOpen}
              onClick={() => onCopySheetOpenChange(true)}
            >
              <ChevronDown size={17} aria-hidden />
            </button>
            <button className="button secondary compact" onClick={() => void share()}><Send size={16} /> Paylaş</button>
          </div>
        </div>
        {product.brand.trim() && <div className="detail-product-brand"><BrandMark brand={product.brand} originPrefix="Menşei: " /></div>}
        <div className="detail-product-badges"><span className={`stock-badge ${product.stock <= 0 ? 'out' : product.stock <= settings.low_stock_threshold ? 'low' : 'ok'}`}>{num(product.stock)} {product.unit || 'Adet'}</span><BoxBadge box={product.box} /></div>
      </div>
      <dl className="detail-list">
        {product.name.trim() && normalize(product.name) !== normalize(product.sku) && <DetailRow label="Ürün adı" value={product.name} />}
        {hasDimensions && <DetailRow label="Ölçü d × D × B" value={`${dimensionText} mm`} />}
        {product.min_order > 0 && <DetailRow label="Min. sipariş" value={`${num(product.min_order)} ${product.unit || 'Adet'}`} />}
        {showPrices && <DetailRow label="Fiyat" value={displayPrice(product.price, product.currency)} />}
        {product.list_price !== null && showPrices && <DetailRow label="Liste fiyatı" value={displayPrice(product.list_price, product.currency)} />}
        <DetailRow label="Kategori" value={product.category} />
        <DetailRow label="Tip" value={product.type} />
        <DetailRow label="Keçe" value={product.seal} />
        <DetailRow label="Barkod" value={product.barcode} />
        <DetailRow label="Eşdeğerler" value={product.equivalents} />
        <DetailRow label="Açıklama" value={product.description} />
      </dl>
      {codeInfo && <section className="code-info" aria-label="Kod açıklaması">
        <h3>Kod açıklaması</h3>
        <div className="code-note">
          <span className="code-chip">{codeInfo.base}</span>
          <div>
            <strong>{codeInfo.type}</strong>
            {codeInfo.size && <p className="code-size">{codeInfo.size}</p>}
            {codeInfo.typeDetail && <p>{codeInfo.typeDetail}</p>}
          </div>
        </div>
        {codeInfo.notes.map((note) => <div className="code-note" key={note.code}>
          <span className="code-chip">{note.code}</span>
          <div>
            <strong>{note.title}</strong>
            {note.detail && <p>{note.detail}</p>}
            {note.sameEverywhere && <p className="code-same">Bütün markalarda aynı yazılır.</p>}
            {note.equivalents.length > 0 && <div className="code-equivalents" aria-label="Diğer markalardaki yazılışı">
              <small>Diğer markalarda</small>
              <ul>{note.equivalents.map((item) => <li key={item.brand}><b>{item.brand}</b> {item.code}</li>)}</ul>
            </div>}
          </div>
        </div>)}
        <p className="code-disclaimer">Açıklamalar üreticilerin genel kodlamasına göredir. Kritik kullanımda üretici kataloğundan teyit edin.</p>
      </section>}
      {canShelf ? <section className="detail-shelves" aria-label="Raflar">
        <h3>Raflar</h3>
        <div className={`detail-location-table${hideShelfQuantities ? ' without-qty' : ''}`} role="table" aria-label="Raf konumları">
          <div className="detail-location-header" role="row">
            <span role="columnheader">Raf</span>
            <span role="columnheader">Kutu durumu</span>
            {!hideShelfQuantities && <span role="columnheader">Adet</span>}
          </div>
          {variantLocations.map(({ variant, location, index }) => {
            const box = location.box || variant.box
            return <div className={`detail-location-row${variant.id === product.id ? ' selected' : ''}`} key={`${variant.id}-${location.shelf}-${index}`} role="row" aria-label={shelfRowsLabel([{ variant, location, index }])}>
              <span className="detail-location-shelf" role="cell">
                <b>{location.shelf || 'Raf belirtilmemiş'}</b>
                {variant.id === product.id && <small className="detail-location-current">Bu ürün</small>}
              </span>
              <span className="detail-location-box" role="cell"><BoxBadge box={box} compact /></span>
              {!hideShelfQuantities && <strong className="detail-location-qty" role="cell">{location.qty === null ? '—' : `${num(location.qty)} ${variant.unit.trim() || 'adet'}`}</strong>}
            </div>
          })}
        </div>
        {shelfQuantities.notes.map(({ variantId, label }) => <p className="detail-location-summary" key={variantId}>{label}</p>)}
      </section> : variants.length > 1 ? <section className="detail-shelves" aria-label="Kutu durumları">
        <h3>Kutu durumları</h3>
        {variants.map((variant) => <div className={`detail-shelf-line${variant.id === product.id ? ' selected' : ''}`} key={variant.id} aria-label={`${variant.box || 'Kutu durumu belirtilmemiş'}, ${num(variant.stock)} adet`}>
          <BoxBadge box={variant.box} compact /><strong>{num(variant.stock)} adet</strong>
        </div>)}
      </section> : null}
      <div className="product-actions detail-actions">
        <ProductCartActions key={product.id} product={product} onToast={onToast} onAdded={() => window.setTimeout(onClose, 320)} />
      </div>
    </Sheet>
    {copySheetOpen && <Sheet title="Kopyalanacak sütunlar" onClose={() => onCopySheetOpenChange(false)}>
      <section className="copy-options-section">
        <div className="copy-column-presets" aria-label="Sütun ön ayarları">
          {(['musteri', 'depo'] as const).map((preset) => (
            <button
              key={preset}
              className={`button compact${selectedCopyPreset === preset ? ' primary' : ' secondary'}`}
              aria-pressed={selectedCopyPreset === preset}
              onClick={() => setCopyColumns(COPY_COLUMN_PRESETS[preset].columns)}
            >
              {COPY_COLUMN_PRESETS[preset].label}
            </button>
          ))}
        </div>
        <div className="copy-column-options">
          {availableColumns.map((column) => (
            <label key={column} className="copy-column-option">
              <input
                type="checkbox"
                checked={savedCopyColumns.columns.includes(column)}
                disabled={column === 'sku'}
                onChange={(event) => setCopyColumns(
                  event.target.checked
                    ? [...savedCopyColumns.columns, column]
                    : savedCopyColumns.columns.filter((item) => item !== column)
                )}
              />
              <span>{COPY_COLUMN_LABELS[column]}</span>
            </label>
          ))}
        </div>
      </section>
    </Sheet>}
    </>
  )
}

function DetailRow({ label, value }: { label: string; value: string }): ReactNode {
  const normalized = value.trim().toLocaleLowerCase('tr-TR')
  if (!normalized || ['belirtilmemiş', 'yok', 'açıklama yok'].includes(normalized)) return null
  return <div className="detail-row"><dt>{label}</dt><dd>{value}</dd></div>
}

function QuantityStepper({ qty, setQty, min, sku }: { qty: number; setQty: (value: number) => void; min: number; sku: string }): ReactNode {
  const [draft, setDraft] = useState(String(qty))
  const beforeEdit = useRef(qty)
  const typed = useRef<number | null>(null)
  useEffect(() => {
    // An amount this field applied while typing keeps the typed text; any other change (stepper, re-add) replaces it.
    const own = typed.current === qty
    typed.current = null
    if (own) return
    beforeEdit.current = qty
    setDraft(String(qty))
  }, [qty])
  const validDraft = /^\d*$/.test(draft)
  const amount = (): number => {
    const value = validDraft ? Number(draft) : beforeEdit.current
    return Number.isFinite(value) ? Math.max(min, Math.floor(value)) : min
  }
  const commit = (value = amount()): void => {
    beforeEdit.current = value
    typed.current = null
    setDraft(String(value))
    setQty(value)
  }
  // A tap on iOS leaves the field focused, so a usable amount applies while typing; anything else restores the amount from before the edit.
  const edit = (next: string): void => {
    setDraft(next)
    const value = /^\d+$/.test(next) && Number(next) >= min ? Number(next) : beforeEdit.current
    if (value === qty) return
    typed.current = value
    setQty(value)
  }
  return <div className="quantity-stepper" role="group" aria-label={`${sku} miktarı`}><button type="button" aria-label="Miktarı azalt" onClick={() => commit(Math.max(min, amount() - min))}><Minus size={16} /></button><input aria-label={`${sku} miktarı`} aria-invalid={!validDraft} inputMode="numeric" value={draft} onChange={(event) => edit(event.target.value)} onBlur={() => commit()} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }} /><button type="button" aria-label="Miktarı artır" onClick={() => commit(amount() + min)}><Plus size={16} /></button></div>
}

function CartPage({ session, settings, customers, products, online, onToast, onOrderCreated, onViewOrders }: {
  session: Session; settings: Settings; customers: Customer[]; products: Product[]; online: boolean; onToast: (message: string) => void; onOrderCreated: () => void; onViewOrders: () => void
}): ReactNode {
  const cart = useCart()
  const [busy, setBusy] = useState(false)
  const [successOrder, setSuccessOrder] = useState<Order | null>(null)
  const busyRef = useRef(false)
  const isDealer = session.user.role !== 'admin'
  const customer = isDealer ? session.customer : customers.find((item) => item.id === cart.customerId) ?? null
  const showPrices = settings.show_prices_to_dealers !== false || hasPerm(session.user, 'prices')
  const currency = cart.lines[0]?.currency ?? customer?.currency ?? settings.default_currency ?? 'TRY'
  const mixedCurrency = cart.lines.some((line) => line.currency !== currency)
  const discountPct = customer?.discount_pct ?? 0
  const lineUnit = (line: (typeof cart.lines)[number]): number | null => priceFor(cart.payment, line.unit_price, line.card_price, settings.card_price_pct)
  const hiddenPrice = cart.lines.some((line) => lineUnit(line) == null)
  const zeroPrice = cart.lines.some((line) => lineUnit(line) === 0)
  const gross = hiddenPrice ? null : cart.lines.reduce((sum, line) => sum + line.qty * (lineUnit(line) ?? 0), 0)
  const subtotal = gross == null ? null : gross * (1 - discountPct / 100)
  const vat = subtotal == null ? null : subtotal * (settings.vat_pct / 100)
  const total = subtotal == null || vat == null ? null : subtotal + vat
  useEffect(() => { cart.refresh(products) }, [products])
  const submit = async (): Promise<void> => {
    if (busyRef.current || !cart.lines.length) return
    if (!online) return onToast('Sipariş oluşturmak için internet bağlantısı gerekir.')
    if (hiddenPrice) return onToast('Bu ürünün fiyatı gizli.')
    if (zeroPrice) return onToast('Bu ürünün fiyatı girilmemiş. Fiyat için lütfen bizi arayın.')
    if (!isDealer && !cart.customerId) return onToast('Lütfen bir bayi/müşteri seçin.')
    if (mixedCurrency) return onToast('Sepette farklı para birimleri var; tek para birimiyle sipariş oluşturun.')
    busyRef.current = true
    setBusy(true)
    try {
      const order = await createOrder({
        customer_id: isDealer ? session.user.customer_id : cart.customerId,
        note: cart.note,
        payment: cart.payment,
        currency,
        vat_pct: settings.vat_pct,
        items: cart.lines.map((line) => ({
          product_id: line.product_id,
          sku: line.sku,
          name: line.name,
          qty: line.qty,
          unit_price: lineUnit(line) ?? 0,
          discount_pct: discountPct
        }))
      })
      logActivity({ kind: 'order', order_id: order.id })
      cart.clear()
      setSuccessOrder(order)
      onOrderCreated()
    } catch (error) {
      onToast(userFacingError(error))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  if (successOrder) return (
    <div className="page success-page">
      <PageTitle title="Sipariş oluşturuldu" />
      <section className="success-card card">
        <div className="success-mark"><Check size={30} /></div>
        <h2>Siparişiniz alındı</h2>
        {successOrder.order_no ? <>
          <p>Sipariş numaranız</p>
          <strong className="success-order-no">{successOrder.order_no}</strong>
          <span className={`status-pill status-${successOrder.status}`}>{STATUS_LABEL[successOrder.status]}</span>
        </> : <p>Sipariş numaranızı Siparişlerim sayfasında görebilirsiniz.</p>}
        <button className="button primary wide" onClick={onViewOrders}>Siparişlerime git</button>
        <button className="button secondary wide" onClick={() => useApp.getState().setTab('products')}>Yeni sipariş</button>
      </section>
    </div>
  )
  if (!cart.lines.length) return <div className="page"><PageTitle title="Sepet" /><div className="empty-state card"><ShoppingCart size={38} /><strong>Sepetiniz boş</strong><span>Ürünler sayfasından ürün ekleyebilirsiniz.</span><button className="button primary" onClick={() => useApp.getState().setTab('products')}>Ürünlere git</button></div></div>
  return (
    <div className="page cart-page">
      <PageTitle title="Sepet" />
      <div className="cart-lines">{cart.lines.map((line) => (
        <article className="cart-line card" key={line.product_id}>
          <div className="cart-line-head"><div><strong className="product-sku">{line.sku}</strong><span className="cart-brand">{brandLabel(line.brand)}</span></div><button className="icon-button danger-icon" onClick={() => cart.remove(line.product_id)} aria-label={`${line.sku} sepetten çıkar`}><Trash2 size={19} /></button></div>
          {line.name.trim() && normalize(line.name) !== normalize(line.sku) && <div className="cart-line-name">{line.name}</div>}
          {line.qty > line.stock && <span className="stock-warning">Stokta {num(line.stock)} {line.stock === 1 ? 'adet' : 'adet'} var</span>}
          <div className="cart-line-bottom"><QuantityStepper qty={line.qty} setQty={(qty) => cart.setQty(line.product_id, qty)} min={line.min_order} sku={line.sku} />{showPrices && <strong>{displayPrice((lineUnit(line) ?? 0) * line.qty, line.currency)}</strong>}</div>
        </article>
      ))}</div>
      <section className="card checkout-card">
        {!isDealer && <label className="field-label">Bayi / Müşteri<select value={cart.customerId ?? ''} onChange={(event) => cart.setCustomer(event.target.value ? Number(event.target.value) : null)}><option value="">Seçin</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.discount_pct ? ` · %${num(customer.discount_pct)}` : ''}</option>)}</select></label>}
        <fieldset className="payment-field"><legend>Ödeme şekli</legend><div className="payment-options"><label><input type="radio" name="payment" checked={cart.payment === 'pesin'} onChange={() => cart.setPayment('pesin')} /> Peşin</label><label><input type="radio" name="payment" checked={cart.payment === 'kart'} onChange={() => cart.setPayment('kart')} /> Kart</label></div></fieldset>
        <label className="field-label">Sipariş notu<textarea value={cart.note} onChange={(event) => cart.setNote(event.target.value)} rows={2} placeholder="Varsa teslimat notu" /></label>
        {showPrices && <dl className="totals">
          <div><dt>Ara toplam</dt><dd>{money(gross, currency)}</dd></div>
          {discountPct > 0 && <div><dt>Bayi indirimi (%{num(discountPct)})</dt><dd>{gross == null || subtotal == null ? 'Fiyat gizli' : `−${money(gross - subtotal, currency)}`}</dd></div>}
          <div><dt>KDV (%{num(settings.vat_pct)})</dt><dd>{money(vat, currency)}</dd></div>
          <div className="total-row"><dt>Genel toplam</dt><dd>{money(total, currency)}</dd></div>
        </dl>}
        {!online && <p className="inline-warning"><WifiOff size={16} /> Sipariş vermek için internet bağlantısı gerekir.</p>}
        {hiddenPrice && <p className="inline-warning">Bu ürünün fiyatı gizli.</p>}
        {zeroPrice && <p className="inline-warning">Bu ürünün fiyatı girilmemiş. Fiyat için lütfen bizi arayın.</p>}
        {mixedCurrency && <p className="inline-warning">Sepette farklı para birimleri var. Tek para birimiyle sipariş oluşturun.</p>}
        <button className="text-button" onClick={() => cart.clear()}><Trash2 size={16} /> Sepeti boşalt</button>
      </section>
      <div className="cart-sticky-summary">
        <div className="cart-summary-copy">
          {showPrices && <span className="cart-summary-breakdown">Ara toplam {money(gross, currency)} · KDV {money(vat, currency)}</span>}
          <span className="cart-summary-label">Genel toplam</span>
          <strong>{showPrices ? money(total, currency) : '—'}</strong>
        </div>
        <button className="button primary" disabled={busy || !online || mixedCurrency || hiddenPrice || zeroPrice} onClick={() => void submit()}><Send size={17} />{busy ? 'Gönderiliyor…' : 'Siparişi gönder'}</button>
      </div>
    </div>
  )
}

function OrdersPage({ settings, refreshKey, selectedOrderId, onSelectOrder, onRefresh, onLoaded }: {
  settings: Settings; refreshKey: number; selectedOrderId: number | null; onSelectOrder: (id: number) => void; onRefresh: () => void; onLoaded: () => void
}): ReactNode {
  const session = useApp((state) => state.session)
  const online = useApp((state) => state.online)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cachedAt, setCachedAt] = useState('')
  const [usingOfflineCache, setUsingOfflineCache] = useState(false)
  const showPrices = settings.show_prices_to_dealers !== false || hasPerm(session?.user, 'prices')
  useEffect(() => {
    let active = true
    const load = async (): Promise<void> => {
      setLoading(true)
      setError('')
      if (!online || navigator.onLine === false) {
        const cached = await readCachedOrders().catch(() => null)
        if (active) {
          setOrders(cached?.orders ?? [])
          setCachedAt(cached?.updatedAt ?? '')
          setUsingOfflineCache(true)
          if (!cached) setError('Çevrimdışı kullanılabilecek kayıtlı sipariş bulunamadı.')
        }
        if (active) setLoading(false)
        return
      }
      try {
        const data = await listOrders()
        const cached = await cacheOrders(data).catch(() => null)
        if (active) {
          setOrders(data)
          setCachedAt(cached?.updatedAt ?? new Date().toISOString())
          setUsingOfflineCache(false)
          onLoaded()
        }
      } catch (reason) {
        const cached = await readCachedOrders().catch(() => null)
        if (active) {
          if (cached) {
            setOrders(cached.orders)
            setCachedAt(cached.updatedAt)
            setUsingOfflineCache(true)
          } else {
            setError(userFacingError(reason))
          }
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [refreshKey, online, onLoaded])
  const offline = usingOfflineCache || !online || navigator.onLine === false
  return (
    <div className="page orders-page">
      <div className="page-heading"><PageTitle title="Siparişler" /><button className="icon-button" onClick={onRefresh} aria-label="Siparişleri yenile"><RefreshCw size={19} /></button></div>
      {offline && cachedAt && <p className="muted offline-note" role="status">Son güncelleme: {new Date(cachedAt).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })} · çevrimdışı</p>}
      {loading && <div className="order-skeletons" aria-label="Siparişler yükleniyor">{Array.from({ length: 4 }, (_, i) => <div className="order-skeleton card" key={i}><i /><i /><i /></div>)}</div>}
      {error && <p className="inline-warning" role="alert">{error}</p>}
      {!loading && !error && orders.length === 0 && <div className="empty-state card"><ClipboardList size={36} /><strong>Henüz sipariş yok</strong><span>Oluşturduğunuz siparişleri burada görebilirsiniz.</span></div>}
      <div className="order-list">{orders.map((order) => (
        <button className="order-card card" key={order.id} onClick={() => onSelectOrder(order.id)}>
          <div className="order-card-top"><strong>{order.order_no}</strong><span className={`status-pill status-${order.status}`}>{STATUS_LABEL[order.status]}</span></div>
          <div className="order-card-meta"><span>{new Date(order.created_at).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</span>{session?.user.role === 'admin' && <span>{order.customer_name}</span>}</div>
          <div className="order-card-bottom"><span>{order.payment === 'kart' ? 'Kart' : 'Peşin'} · {(order as Order & { item_count?: number }).item_count ?? '—'} kalem</span>{showPrices && <strong>{money(order.total, order.currency)}</strong>}</div>
          {selectedOrderId === order.id && <span className="sr-only">Seçili</span>}
        </button>
      ))}</div>
    </div>
  )
}

function OrderDetail({ id, settings, onClose, onRefresh, onToast }: { id: number; settings: Settings; onClose: () => void; onRefresh: () => void; onToast: (message: string) => void }): ReactNode {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [cachedAt, setCachedAt] = useState('')
  const [usingOfflineCache, setUsingOfflineCache] = useState(false)
  const [cancelBusy, setCancelBusy] = useState(false)
  const session = useApp((state) => state.session)
  const online = useApp((state) => state.online)
  const showPrices = settings.show_prices_to_dealers !== false || hasPerm(session?.user, 'prices')
  useEffect(() => {
    let active = true
    const load = async (): Promise<void> => {
      setError('')
      if (!online || navigator.onLine === false) {
        const cached = await readCachedOrder(id).catch(() => null)
        if (active) {
          setOrder(cached?.order ?? null)
          setCachedAt(cached?.updatedAt ?? '')
          setUsingOfflineCache(true)
          if (!cached) setError('Sipariş ayrıntısı çevrimdışıyken kullanılamıyor.')
        }
        return
      }
      try {
        const value = await getOrder(id)
        if (value) {
          const cached = await cacheOrder(value).catch(() => null)
          if (active) setCachedAt(cached?.updatedAt ?? new Date().toISOString())
        }
        if (active) {
          setOrder(value)
          setUsingOfflineCache(false)
        }
      } catch (reason) {
        const cached = await readCachedOrder(id).catch(() => null)
        if (active && cached) {
          setOrder(cached.order)
          setCachedAt(cached.updatedAt)
          setUsingOfflineCache(true)
        } else if (active) {
          setError(userFacingError(reason))
        }
      }
    }
    void load()
    return () => { active = false }
  }, [id, online])
  const canCancel = !!order &&
    session?.user.role === 'bayi' &&
    order.customer_id === session.customer?.id &&
    order.status === 'beklemede' &&
    !usingOfflineCache &&
    online &&
    navigator.onLine !== false
  const onCancel = async (): Promise<void> => {
    if (!order || !canCancel || cancelBusy) return
    if (!window.confirm('Sipariş iptal edilsin mi? Bu işlem geri alınamaz.')) return
    setCancelBusy(true)
    try {
      await cancelOrder(order.id)
      onRefresh()
      onToast('Sipariş iptal edildi.')
      const updated = await getOrder(order.id)
      if (updated) {
        await cacheOrder(updated).catch(() => undefined)
        setOrder(updated)
      }
    } catch (reason) {
      setError(userFacingError(reason))
    } finally {
      setCancelBusy(false)
    }
  }
  return (
    <Sheet title="Sipariş ayrıntısı" onClose={onClose}>
      {usingOfflineCache && cachedAt && <p className="muted offline-note" role="status">Son güncelleme: {new Date(cachedAt).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })} · çevrimdışı</p>}
      {!order && !error && <p className="muted">Sipariş yükleniyor…</p>}
      {error && <p className="error-text">{error}</p>}
      {order && <>
        <div className="order-detail-head"><strong>{order.order_no}</strong><span className={`status-pill status-${order.status}`}>{STATUS_LABEL[order.status]}</span></div>
        <p className="muted">{new Date(order.created_at).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}</p>
        {order.note && <p className="order-note">{order.note}</p>}
        <div className="detail-order-lines">{(order.items ?? []).map((item) => <div className="detail-order-item" key={item.id}><div><strong className="product-sku">{item.sku}</strong><span>{item.name}</span></div><span>{num(item.qty)} adet</span>{showPrices && <strong>{money(item.line_total, order.currency)}</strong>}</div>)}</div>
        {showPrices && (
          <dl className="totals">
            <div><dt>Ara toplam</dt><dd>{money(order.subtotal + order.discount, order.currency)}</dd></div>
            {order.discount > 0 && <div><dt>İndirim</dt><dd>−{money(order.discount, order.currency)}</dd></div>}
            <div><dt>KDV ({num(order.vat_pct)}%)</dt><dd>{money(order.vat, order.currency)}</dd></div>
            <div className="total-row"><dt>Genel toplam</dt><dd>{money(order.total, order.currency)}</dd></div>
          </dl>
        )}
        {canCancel && <button className="button danger wide" disabled={cancelBusy} onClick={() => void onCancel()}>{cancelBusy ? 'İptal ediliyor…' : 'Siparişi iptal et'}</button>}
      </>}
    </Sheet>
  )
}

function AccountPage({ session, online, onLogout, onDeleteAccount, backInterceptRef, themePreference, onThemeChange }: {
  session: Session; online: boolean; onLogout: () => void; onDeleteAccount: () => Promise<void>; backInterceptRef: { current: (() => void) | null }; themePreference: ThemePreference; onThemeChange: (preference: ThemePreference) => void
}): ReactNode {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirmed, setDeleteConfirmed] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const closeDelete = (): void => {
    if (deleteBusy) return
    setDeleteOpen(false)
    setDeleteConfirmed(false)
    setDeleteError('')
  }
  useEffect(() => {
    if (!deleteOpen) return
    backInterceptRef.current = closeDelete
    return () => { backInterceptRef.current = null }
  })
  const confirmDelete = async (): Promise<void> => {
    setDeleteBusy(true)
    setDeleteError('')
    try {
      await onDeleteAccount()
    } catch (error) {
      setDeleteError(userFacingError(error))
      setDeleteBusy(false)
    }
  }
  const themeGroup = useRef<HTMLDivElement>(null)
  const themeOptions: { value: ThemePreference; label: string; icon: typeof Monitor }[] = [
    { value: 'system', label: 'Sistem', icon: Monitor },
    { value: 'light', label: 'Açık', icon: Sun },
    { value: 'dark', label: 'Koyu', icon: Moon }
  ]
  const handleThemeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const current = themeOptions.findIndex(({ value }) => value === themePreference)
    let next: number
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % themeOptions.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + themeOptions.length) % themeOptions.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = themeOptions.length - 1
    else return
    event.preventDefault()
    const preference = themeOptions[next].value
    onThemeChange(preference)
    requestAnimationFrame(() => themeGroup.current?.querySelector<HTMLButtonElement>(`[data-theme-choice="${preference}"]`)?.focus())
  }
  return (
    <div className="page account-page">
      <PageTitle title="Hesap" />
      <section className="profile-card card">
        <div className="profile-avatar">{(session.user.display_name || session.user.username).charAt(0).toLocaleUpperCase('tr-TR')}</div>
        <div><strong>{session.user.display_name || session.user.username}</strong><span>{session.customer?.name ?? (session.user.role === 'admin' ? 'Yönetici' : session.user.role === 'ara' ? 'Ara kullanıcı' : 'Bayi')}</span></div>
      </section>
      <section className="card theme-setting-card" aria-labelledby="theme-heading">
        <h2 id="theme-heading">Görünüm</h2>
        <div className="theme-choice-group" role="radiogroup" aria-labelledby="theme-heading" onKeyDown={handleThemeKeyDown} ref={themeGroup}>
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <button type="button" className="theme-choice" key={value} data-theme-choice={value} role="radio" aria-label={label} aria-checked={themePreference === value} tabIndex={themePreference === value ? 0 : -1} onClick={() => onThemeChange(value)}>
              <Icon size={16} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </section>
      <section className="card account-list">
        {session.customer?.code && <InfoRow label="Cari kodu" value={session.customer.code} />}
        {session.customer?.phone && <InfoRow label="Telefon" value={session.customer.phone} />}
        <InfoRow label="Kullanıcı adı" value={session.user.username} />
        <InfoRow label="Uygulama sürümü" value={APP_VERSION} />
      </section>
      <div className="account-actions">
        <button className="button danger wide" onClick={onLogout}>Çıkış yap</button>
        <button className="text-button delete-account-link" onClick={() => { dismissIOSKeyboard(); setDeleteOpen(true) }}>Hesabımı sil</button>
      </div>
      {deleteOpen && (
        <Sheet
          title="Hesabımı sil"
          onClose={closeDelete}
          footer={
            <div className="delete-account-actions">
              <button className="button secondary" onClick={closeDelete} disabled={deleteBusy}>Vazgeç</button>
              <button className="button danger" onClick={() => void confirmDelete()} disabled={!deleteConfirmed || deleteBusy || !online}>{deleteBusy ? 'Siliniyor…' : 'Hesabımı kalıcı olarak sil'}</button>
            </div>
          }
        >
          <div className="delete-account">
            <p><strong>{session.user.username}</strong> hesabı kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>
            <ul>
              <li>Bu kullanıcı adı ve şifreyle bir daha giriş yapamazsınız.</li>
              <li>Sepetiniz ve bu cihazdaki verileriniz silinir.</li>
              <li>Verdiğiniz siparişler, yasal ve ticari kayıt olarak Yamansa Rulman'da saklanır.</li>
            </ul>
            <label className="delete-account-check">
              <input type="checkbox" checked={deleteConfirmed} disabled={deleteBusy} onChange={(event) => setDeleteConfirmed(event.target.checked)} />
              <span>Hesabımın kalıcı olarak silineceğini anlıyorum.</span>
            </label>
            {!online && <p className="error-text" role="status">Hesabı silmek için internet bağlantısı gerekir.</p>}
            {deleteError && <p className="error-text" role="alert">{deleteError}</p>}
          </div>
        </Sheet>
      )}
      <p className="version-note">Yamansa Rulman B2B · {APP_VERSION}</p>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }): ReactNode {
  return <div className="info-row"><span>{label}</span><strong>{value}</strong></div>
}

function UpdateSheet({ update, onClose }: { update: AndroidUpdate; onClose: () => void }): ReactNode {
  return <Sheet title="Güncelleme var" onClose={onClose}><div className="update-content"><div className="update-icon"><Download size={25} /></div><h2>Yeni sürüm {update.version}</h2><p>Uygulamanın yeni sürümü hazır.</p><button className="button primary wide" onClick={() => external(update.url)}><Download size={18} /> İndir</button></div></Sheet>
}

function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }): ReactNode {
  return (
    <div className="sheet-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="bottom-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-handle" />
        <div className="sheet-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Kapat"><X size={21} /></button></div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-footer">{footer}</div>}
      </section>
    </div>
  )
}

function PageTitle({ title }: { title: string }): ReactNode {
  return <div className="page-title"><h1>{title}</h1></div>
}
