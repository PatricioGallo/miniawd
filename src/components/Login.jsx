import { useState } from 'react'
import * as api from '@api'
import { CatMark } from './Logo.jsx'
import { GAMES } from '../games.jsx'
import { go } from '../router.js'

function GoogleLogo({ size = 20 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5Z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44Z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5Z" />
    </svg>
  )
}

export default function Login({ next = 'estadisticas' }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', password: '', firstName: '', lastName: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'login') await api.signIn(form.username, form.password)
      else await api.signUp(form)
      go(next)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  const google = async () => {
    setBusy(true)
    setError('')
    try {
      await api.signInWithGoogle()
      if (api.MOCK) go(next)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
      <div className="card login-card">
        <div className="login-head">
          <CatMark size={44} />
          <h1>{mode === 'login' ? 'Entrá a tu cuenta' : 'Creá tu cuenta'}</h1>
          <div className="login-apps">
            {GAMES.map((g) => (
              <img key={g.id} className="app-icon" src={g.logo} alt={g.name} width={36} height={36} />
            ))}
          </div>
          <p className="muted">
            Es la misma cuenta de {GAMES.map((g) => g.name).join(', ').replace(/, ([^,]*)$/, ' y $1')}.
          </p>
        </div>

        <button type="button" className="btn btn-google" onClick={google} disabled={busy}>
          <GoogleLogo /> Continuar con Google
        </button>
        <div className="divider"><span>o con tu usuario</span></div>

        <form onSubmit={submit} className="form">
          {mode === 'signup' && (
            <div className="row2">
              <label>
                Nombre
                <input value={form.firstName} onChange={set('firstName')} autoComplete="given-name" />
              </label>
              <label>
                Apellido
                <input value={form.lastName} onChange={set('lastName')} autoComplete="family-name" />
              </label>
            </div>
          )}
          <label>
            {mode === 'login' ? 'Usuario o mail' : 'Usuario'}
            <input value={form.username} onChange={set('username')} autoComplete="username" autoCapitalize="none" required />
          </label>
          <label>
            Contraseña
            <input type="password" value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>
            {busy ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
          </button>
        </form>

        <p className="muted center small">
          {mode === 'login' ? '¿No tenés cuenta? ' : '¿Ya tenés cuenta? '}
          <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}>
            {mode === 'login' ? 'Creala acá' : 'Entrá'}
          </button>
        </p>
      </div>
    </div>
  )
}
