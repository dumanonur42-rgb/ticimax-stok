import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import type { Customer, CustomerInput, DealerLogin, Perm, Session, User, UserRole } from '@shared/types'
import { createHash } from 'node:crypto'
import { clearStoredSession, cloud, cloudError, ephemeralCloud, getStoredValue, isConnectivityError, must, mustVoid, removeStoredValue, SESSION_CACHE_STORAGE_KEY, SESSION_LOGIN_STORAGE_KEY, setStoredValue } from '../cloud/client'
import { fromCustomer, toCustomer, toUser } from '../cloud/map'

const LOGIN_DOMAIN = 'login.yamansab2b.app'

/** Accounts are username-based; Supabase Auth needs an e-mail, so we derive a stable synthetic one. */
export function loginEmail(username: string): string {
  const lower = username.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')
  const slug = lower
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9._-]/g, '')
  const tag = createHash('sha1').update(lower).digest('hex').slice(0, 8)
  return `${slug || 'u'}-${tag}@${LOGIN_DOMAIN}`
}

function validateUsername(username: string): string {
  const u = username.trim().replace(/\s+/g, ' ')
  if (u.length < 3) throw new Error('Kullanıcı adı en az 3 karakter olmalı.')
  if (!/^[\p{L}\p{N} ._-]+$/u.test(u)) throw new Error('Kullanıcı adı yalnızca harf, rakam, boşluk, nokta, alt çizgi ve tire içerebilir.')
  return u
}

function validatePassword(p: string): void {
  if (p.length < 6) throw new Error('Şifre en az 6 karakter olmalı.')
}

async function profileOf(userId: string): Promise<User | null> {
  const r = await cloud().from('profiles').select('*').eq('id', userId).maybeSingle()
  if (r.error) throw Object.assign(cloudError(r.error), { status: r.status })
  return r.data ? toUser(r.data) : null
}

async function sessionOf(user: User): Promise<Session> {
  let customer: Customer | null = null
  if (user.customer_id !== null) {
    const r = await cloud().from('customers').select('*').eq('id', user.customer_id).maybeSingle()
    if (r.error) throw cloudError(r.error)
    customer = r.data ? toCustomer(r.data) : null
  }
  const s: Session = { user, customer }
  rememberSession(s)
  return s
}

/**
 * The last confirmed profile is kept with the encrypted auth cache so the app can open with the signed-in user while
 * the cloud is unreachable (the refresh token on disk still proves who was signed in). Cleared on sign-out.
 */
function rememberSession(s: Session): void {
  setStoredValue(SESSION_CACHE_STORAGE_KEY, JSON.stringify(s))
}

export function rememberedSession(userId: string | null): Session | null {
  const value = getStoredValue(SESSION_CACHE_STORAGE_KEY)
  if (!value) return null
  try {
    const s = JSON.parse(value) as Session
    s.user.perms ??= []
    return userId === null || s.user.id === userId ? s : null
  } catch {
    return null
  }
}

function forgetSession(): void {
  removeStoredValue(SESSION_CACHE_STORAGE_KEY)
}

function rememberCredentials(username: string, password: string): void {
  setStoredValue(SESSION_LOGIN_STORAGE_KEY, JSON.stringify({ username, password }))
}

function rememberedCredentials(): { username: string; password: string } | null {
  const value = getStoredValue(SESSION_LOGIN_STORAGE_KEY)
  if (!value) return null
  try {
    const parsed = JSON.parse(value) as { username?: unknown; password?: unknown }
    if (typeof parsed.username === 'string' && typeof parsed.password === 'string') {
      return { username: parsed.username, password: parsed.password }
    }
  } catch {}
  return null
}

function forgetCredentials(): void {
  removeStoredValue(SESSION_LOGIN_STORAGE_KEY)
}

export async function trySilentReauth(): Promise<string | null> {
  const creds = rememberedCredentials()
  if (!creds) return null
  const auth = await cloud().auth.signInWithPassword({ email: loginEmail(creds.username), password: creds.password })
  if (!auth.error && auth.data.user?.id) {
    return auth.data.user.id
  }
  if (auth.error && /Invalid login credentials/i.test(auth.error.message)) {
    forgetCredentials()
    forgetSession()
    clearStoredSession()
  }
  return null
}

export function isTransientRestoreError(error: unknown): boolean {
  if (isConnectivityError(error) || isAuthRetryableFetchError(error)) return true
  if (typeof error !== 'object' || error === null || !('status' in error)) return false
  const status = Number((error as { status: unknown }).status)
  return Number.isFinite(status) && status >= 500
}

export async function login(username: string, password: string): Promise<Session> {
  const sb = cloud()
  const auth = await sb.auth.signInWithPassword({ email: loginEmail(username), password })
  if (auth.error) throw cloudError(auth.error)
  const user = await profileOf(auth.data.user.id)
  if (!user || !user.active) {
    await sb.auth.signOut({ scope: 'local' })
    throw new Error(user ? 'Hesabınız devre dışı bırakılmış.' : 'Kullanıcı adı veya şifre hatalı.')
  }
  if (!user.approved) {
    await sb.auth.signOut({ scope: 'local' })
    throw new Error('Hesabınız henüz yönetici tarafından onaylanmadı.')
  }
  rememberCredentials(username, password)
  return sessionOf(user)
}

export async function logout(): Promise<void> {
  forgetSession()
  forgetCredentials()
  const r = await cloud().auth.signOut({ scope: 'local' })
  if (r.error) {
    console.error('signOut failed', r.error)
    clearStoredSession()
  }
}

/**
 * The remembered Supabase session (refresh token on disk), or null when nobody is signed in. When the cloud
 * cannot be reached the last confirmed profile is used so queued work and the catalog mirror stay available.
 */
export async function currentSession(): Promise<Session | null> {
  let r = await cloud().auth.getSession()
  let userId = r.data?.session?.user?.id ?? null
  if (r.error || !userId) {
    const reauthedId = await trySilentReauth().catch(() => null)
    if (reauthedId) {
      userId = reauthedId
      r = await cloud().auth.getSession()
    }
  }
  if (!userId) {
    const remembered = rememberedSession(null)
    if (remembered) return remembered
    if (r.error && isTransientRestoreError(r.error)) throw r.error
    forgetSession()
    clearStoredSession()
    return null
  }
  try {
    const user = await profileOf(userId)
    if (!user || !user.active || !user.approved) {
      forgetSession()
      forgetCredentials()
      clearStoredSession()
      return null
    }
    return await sessionOf(user)
  } catch (e) {
    const remembered = rememberedSession(userId) ?? rememberedSession(null)
    if (remembered) return remembered
    if (isTransientRestoreError(e)) throw e
    forgetSession()
    clearStoredSession()
    throw e
  }
}

export function currentUserId(): Promise<string | null> {
  return cloud()
    .auth.getSession()
    .then((r) => r.data.session?.user.id ?? null)
}

export async function changePassword(username: string, current: string, next: string): Promise<void> {
  validatePassword(next)
  const sb = cloud()
  const check = await ephemeralCloud().auth.signInWithPassword({ email: loginEmail(username), password: current })
  if (check.error) throw new Error('Mevcut şifre hatalı.')
  mustVoid(await sb.auth.updateUser({ password: next }))
  rememberCredentials(username, next)
}

/** Self-service sign-up: a dealer account with its own company card, locked until an administrator approves it. */
export function validatePhone(phone: string): string {
  const p = phone.trim().replace(/\s+/g, ' ')
  if (p.replace(/\D/g, '').length < 10) throw new Error('Geçerli bir telefon numarası girin (en az 10 rakam).')
  if (p.length > 40) throw new Error('Telefon numarası çok uzun.')
  return p
}

export function validateEmail(email: string): string {
  const e = email.trim()
  if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) throw new Error('E-posta adresi geçersiz.')
  if (e.length > 120) throw new Error('E-posta adresi çok uzun.')
  return e
}

export async function registerUser(input: {
  username: string
  display_name: string
  company_name: string
  phone: string
  email: string
  password: string
}): Promise<void> {
  const username = validateUsername(input.username)
  validatePassword(input.password)
  const company = input.company_name.trim()
  if (company.length < 2) throw new Error('İşletme adı girilmelidir.')
  const display = input.display_name.trim() || company
  const phone = validatePhone(input.phone)
  const email = validateEmail(input.email)
  const r = await ephemeralCloud().auth.signUp({
    email: loginEmail(username),
    password: input.password,
    options: { data: { username, display_name: display, company_name: company, phone, email } }
  })
  if (r.error) throw cloudError(r.error)
}

/**
 * Administrator opens a dealer together with its login: the sign-up trigger creates the profile and a company
 * card (name = firm), the profile is approved on the spot and the card is completed with the form fields.
 */
export async function createDealerAccount(customer: CustomerInput, login: DealerLogin): Promise<Customer> {
  const username = validateUsername(login.username)
  validatePassword(login.password)
  const name = customer.name.trim()
  if (name.length < 2) throw new Error('Firma adı girilmelidir.')
  const display = login.display_name.trim() || customer.contact.trim() || name
  const created = await ephemeralCloud().auth.signUp({
    email: loginEmail(username),
    password: login.password,
    options: { data: { username, display_name: display, company_name: name } }
  })
  if (created.error) throw cloudError(created.error)
  const id = created.data.user?.id
  if (!id) throw new Error('Kullanıcı oluşturulamadı.')
  const sb = cloud()
  try {
    const profile = toUser(must(await sb.from('profiles').update({ role: 'bayi', active: true, approved: true }).eq('id', id).select('*').single()))
    if (profile.customer_id === null) throw new Error('Cari kart oluşturulamadı.')
    const { code, ...rest } = fromCustomer({ ...customer, name, code: customer.code.trim() })
    const patch = code ? { code, ...rest } : rest
    return toCustomer(must(await sb.from('customers').update(patch).eq('id', profile.customer_id).select('*').single()))
  } catch (err) {
    try {
      await sb.rpc('admin_delete_user', { p_user: id })
    } catch {}
    throw err
  }
}

export async function listUsers(): Promise<User[]> {
  const r = await cloud().from('profiles').select('*').order('approved').order('username')
  return must(r).map(toUser)
}

export async function saveUser(u: {
  id?: string
  username: string
  display_name: string
  role: UserRole
  perms: Perm[]
  customer_id: number | null
  password?: string
  active: number
}): Promise<User> {
  const sb = cloud()
  const username = validateUsername(u.username)
  const perms = u.role === 'admin' ? [] : u.perms
  if (u.id) {
    if (u.password) validatePassword(u.password)
    const r = await sb
      .from('profiles')
      .update({ username, display_name: u.display_name.trim(), role: u.role, perms, customer_id: u.customer_id, active: !!u.active })
      .eq('id', u.id)
      .select('*')
      .single()
    const user = toUser(must(r))
    if (u.password) mustVoid(await sb.rpc('admin_set_password', { p_user: u.id, p_password: u.password }))
    return user
  }
  if (!u.password) throw new Error('Yeni kullanıcı için şifre girin.')
  validatePassword(u.password)
  const created = await ephemeralCloud().auth.signUp({
    email: loginEmail(username),
    password: u.password,
    options: { data: { username, display_name: u.display_name.trim() || username } }
  })
  if (created.error) throw cloudError(created.error)
  const id = created.data.user?.id
  if (!id) throw new Error('Kullanıcı oluşturulamadı.')
  try {
    const autoCard = u.customer_id != null ? (must(await sb.from('profiles').select('customer_id').eq('id', id).single()).customer_id as number | null) : null
    const r = await sb
      .from('profiles')
      .update({ role: u.role, perms, customer_id: u.customer_id ?? undefined, active: !!u.active, approved: true })
      .eq('id', id)
      .select('*')
      .single()
    const user = toUser(must(r))
    mustVoid(await sb.rpc('admin_set_password', { p_user: id, p_password: u.password }))
    if (autoCard && autoCard !== u.customer_id) await dropUnusedCard(sb, autoCard)
    return user
  } catch (err) {
    try {
      await sb.rpc('admin_delete_user', { p_user: id })
    } catch {}
    throw err
  }
}

export async function revealPassword(id: string): Promise<string | null> {
  return must(await cloud().rpc('admin_get_password', { p_user: id })) ?? null
}

export async function approveUser(id: string): Promise<User> {
  const r = await cloud().from('profiles').update({ approved: true, active: true }).eq('id', id).select('*').single()
  return toUser(must(r))
}

/** Removes a dealer card nothing references any more (no orders, no logins); returns the removed card. */
async function dropUnusedCard(sb: ReturnType<typeof cloud>, cardId: number): Promise<Customer | null> {
  const orders = must(await sb.from('orders').select('id').eq('customer_id', cardId).limit(1))
  const logins = must(await sb.from('profiles').select('id').eq('customer_id', cardId).limit(1))
  if (orders.length > 0 || logins.length > 0) return null
  const card = must(await sb.from('customers').select('*').eq('id', cardId).maybeSingle())
  if (!card) return null
  mustVoid(await sb.from('customers').delete().eq('id', cardId))
  return toCustomer(card)
}

/**
 * Moves a login under an existing dealer card. A pending applicant is approved by this; an
 * already approved login keeps its active/passive state. The applicant's auto-created card is
 * removed once nothing references it, and its phone/e-mail are carried over to the target card
 * (into empty fields, otherwise into the notes) so the contact details are not lost.
 */
export async function attachUser(userId: string, customerId: number): Promise<User> {
  const sb = cloud()
  const before = toUser(must(await sb.from('profiles').select('*').eq('id', userId).single()))
  if (before.role === 'admin') throw new Error('Yönetici hesabı bir bayiye bağlanamaz.')
  const target = toCustomer(must(await sb.from('customers').select('*').eq('id', customerId).single()))
  const patch = before.approved ? { customer_id: customerId } : { customer_id: customerId, approved: true, active: true }
  const user = toUser(must(await sb.from('profiles').update(patch).eq('id', userId).select('*').single()))
  const old = before.customer_id
  if (old && old !== customerId) {
    const removed = await dropUnusedCard(sb, old)
    if (removed && (removed.phone || removed.email)) {
      const fill: Partial<Pick<Customer, 'phone' | 'email' | 'notes'>> = {}
      if (removed.phone && !target.phone) fill.phone = removed.phone
      if (removed.email && !target.email) fill.email = removed.email
      const leftover = [removed.phone && target.phone ? removed.phone : '', removed.email && target.email ? removed.email : ''].filter(Boolean)
      if (leftover.length > 0) fill.notes = [target.notes, `${user.display_name || user.username} (${user.username}): ${leftover.join(' · ')}`].filter(Boolean).join('\n')
      mustVoid(await sb.from('customers').update(fill).eq('id', customerId))
    }
  }
  return user
}

export async function deleteUser(id: string): Promise<void> {
  mustVoid(await cloud().rpc('admin_delete_user', { p_user: id }))
}
