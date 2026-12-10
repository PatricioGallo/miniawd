// Formulario de contacto del inicio: nombre, apellido, mail y mensaje.
// Se guarda en la base (con o sin cuenta) y lo leen los administradores en Administración → Mensajes;
// además les llega una notificación.
import { useEffect, useState } from 'react'
import * as api from '@api'

const MAX = 2000

export default function Contact({ profile }) {
  const [form, setForm] = useState({
    firstName: profile?.first_name ?? '',
    lastName: profile?.last_name ?? '',
    email: '',
    message: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // Si el perfil llega después (entrando directo a #/contacto), completa lo que siga vacío
  useEffect(() => {
    if (!profile) return
    setForm((f) => ({
      ...f,
      firstName: f.firstName || profile.first_name || '',
      lastName: f.lastName || profile.last_name || '',
    }))
  }, [profile?.first_name, profile?.last_name])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.sendContact(form)
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (sent)
    return (
      <div className="card contact-card contact-sent" role="status">
        <span className="contact-check" aria-hidden="true">✓</span>
        <h3>¡Gracias, {form.firstName.trim()}!</h3>
        <p className="muted">
          Nos llegó tu mensaje. Te respondemos a <strong>{form.email.trim()}</strong>.
        </p>
        <button
          className="link"
          onClick={() => {
            setSent(false)
            setForm((f) => ({ ...f, message: '' }))
          }}
        >
          Mandar otro mensaje
        </button>
      </div>
    )

  return (
    <form className="card contact-card form" onSubmit={submit}>
      <div className="row2">
        <label>
          Nombre
          <input value={form.firstName} onChange={set('firstName')} autoComplete="given-name" maxLength={40} required />
        </label>
        <label>
          Apellido
          <input value={form.lastName} onChange={set('lastName')} autoComplete="family-name" maxLength={40} required />
        </label>
      </div>
      <label>
        Mail
        <input type="email" value={form.email} onChange={set('email')} autoComplete="email" autoCapitalize="none" spellCheck="false" maxLength={120} required />
      </label>
      <label>
        Contanos tu idea
        <textarea value={form.message} onChange={set('message')} maxLength={MAX} minLength={5} rows={6} required placeholder="Quiero una página para…" />
      </label>
      <div className="contact-foot">
        <span className="muted small">{form.message.length} / {MAX}</span>
        <button className="btn primary big" disabled={busy}>{busy ? 'Mandando…' : 'Mandar mensaje'}</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted small contact-legal">
        Usamos tus datos solo para responderte. Mirá la <a href="#/privacidad">política de privacidad</a> y
        los <a href="#/terminos">términos y condiciones</a>.
      </p>
    </form>
  )
}
