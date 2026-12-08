import { LogIn, UserPlus } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import logo from '@/assets/logo.png'
import { GlobeScene } from '@/components/Brand'
import { Field } from '@/components/ui'
import { api } from '@/lib/api'
import { useApp } from '@/store/app'

type Mode = 'login' | 'register'

export function Login({ sessionNotice }: { sessionNotice: string }): ReactNode {
  const setSession = useApp((s) => s.setSession)
  const go = useApp((s) => s.go)
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [capsLock, setCapsLock] = useState(false)

  const switchMode = (m: Mode): void => {
    setMode(m)
    setError('')
    setNotice('')
    setPassword('')
    setPassword2('')
    setCapsLock(false)
  }

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'login') {
        if (!username.trim() || !password) throw new Error('Kullanıcı adı ve şifre zorunludur.')
        const session = await api('auth:login', { username, password })
        setSession(session)
        go('dashboard')
      } else {
        if (username.trim().length < 3) throw new Error('Kullanıcı adı en az 3 karakter olmalıdır.')
        if (companyName.trim().length < 2) throw new Error('İşletme adı en az 2 karakter olmalıdır.')
        if (password.length < 6) throw new Error('Şifre en az 6 karakter olmalıdır.')
        if (!password2) throw new Error('Şifre tekrarını girin.')
        if (password !== password2) throw new Error('Şifreler birbiriyle eşleşmiyor.')
        await api('auth:register', { username, display_name: displayName, company_name: companyName, phone, email, password })
        switchMode('login')
        setNotice('Kaydınız alındı. Bir yönetici bayi hesabınızı onayladığında giriş yapabilirsiniz.')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const isRegister = mode === 'register'

  return (
    <div className="login">
      <aside className="login-side" aria-hidden>
        <img className="brand-logo" src={logo} alt="" />
        <div>
          <h2>Rulman stoklarına anında erişim</h2>
          <p>Stok kodu, ölçü veya marka ile arayın; sepete ekleyin, siparişinizi oluşturun.</p>
        </div>
        <small style={{ color: 'var(--navy-muted)' }}>yamansarulman.com</small>
        <GlobeScene size={420} />
      </aside>
      <div className="login-form">
        <form className="card" noValidate onSubmit={submit} aria-labelledby="login-title" aria-describedby={error ? 'login-feedback' : sessionNotice ? 'login-feedback' : notice ? 'login-feedback' : undefined}>
          <h1 id="login-title" style={{ fontSize: '1.4rem', marginBottom: 4 }}>
            {isRegister ? 'Kayıt ol' : 'Oturum aç'}
          </h1>
          <p className="muted" style={{ marginBottom: 18 }}>
            {isRegister ? 'Bayi hesabınız yönetici onayından sonra açılır; firma ve vergi bilgilerinizi giriş yaptıktan sonra Ayarlar › Firma bilgilerim bölümünden tamamlayabilirsiniz.' : 'Yamansa Rulman B2B hesabınızla giriş yapın.'}
          </p>
          <div className="grid" style={{ gap: 14 }}>
            <Field label="Kullanıcı adı">
              {(id) => (
                <input id={id} className="input" autoComplete="username" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} required minLength={isRegister ? 3 : undefined} />
              )}
            </Field>
            {isRegister && (
              <>
                <Field label="İşletme adı">
                  {(id) => <input id={id} className="input" autoComplete="organization" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required minLength={2} />}
                </Field>
                <Field label="Ad Soyad">{(id) => <input id={id} className="input" autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />}</Field>
                <Field label="Telefon">
                  {(id) => (
                    <input id={id} className="input" type="tel" autoComplete="tel" placeholder="05xx xxx xx xx" value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={40} />
                  )}
                </Field>
                <Field label="E-posta (isteğe bağlı)">
                  {(id) => <input id={id} className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} />}
                </Field>
              </>
            )}
            <Field label="Şifre">
              {(id) => (
                <input
                  id={id}
                  className="input"
                  type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                  onBlur={() => setCapsLock(false)}
                  required
                  minLength={isRegister ? 6 : undefined}
                />
              )}
            </Field>
            {capsLock && <p className="login-caps-warning" role="status">Caps Lock açık.</p>}
            {isRegister && (
              <Field label="Şifre (tekrar)">
                {(id) => <input id={id} className="input" type="password" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))} onBlur={() => setCapsLock(false)} required />}
              </Field>
            )}
            <div
              id="login-feedback"
              className={`login-feedback${error || sessionNotice ? ' error' : notice ? ' success' : ''}`}
              role={error || sessionNotice ? 'alert' : 'status'}
              aria-live="polite"
            >
              {error || sessionNotice || notice || '\u00a0'}
            </div>
            <button className="btn primary" type="submit" disabled={busy} style={{ height: 44 }}>
              {isRegister ? <UserPlus size={18} aria-hidden /> : <LogIn size={18} aria-hidden />}
              {busy ? (isRegister ? 'Kaydediliyor…' : 'Giriş yapılıyor…') : isRegister ? 'Kayıt ol' : 'Giriş yap'}
            </button>
            <div className="row small" style={{ justifyContent: 'center', gap: 6 }}>
              <span className="faint">{isRegister ? 'Zaten hesabınız var mı?' : 'Hesabınız yok mu?'}</span>
              <button type="button" className="btn ghost sm" onClick={() => switchMode(isRegister ? 'login' : 'register')}>
                {isRegister ? 'Giriş yap' : 'Kayıt ol'}
              </button>
            </div>
            {!isRegister && (
              <p className="faint small" style={{ margin: 0 }}>
                Giriş yaptığınızda oturumunuz hatırlanır; yalnızca "Oturumu kapat" seçtiğinizde tekrar şifre istenir.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
