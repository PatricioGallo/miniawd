import { useCallback, useEffect, useState } from 'react'
import * as api from '@api'
import Header from './components/Header.jsx'
import Home from './components/Home.jsx'
import Login from './components/Login.jsx'
import MyStats from './components/MyStats.jsx'
import Admin from './components/Admin.jsx'
import Footer from './components/Footer.jsx'
import Loading from './components/Loading.jsx'
import Legal from './components/Legal.jsx'
import ContactPage from './components/ContactPage.jsx'
import Settings from './components/Settings.jsx'
import { go, readRoute } from './router.js'


export default function App() {
  const [route, setRoute] = useState(readRoute)
  const [user, setUser] = useState(undefined) // undefined = todavía no sabemos
  const [stats, setStats] = useState(null)
  const [statsError, setStatsError] = useState('')

  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    api.getSessionUser().then(setUser)
    return api.onAuthChange(setUser)
  }, [])

  const loadStats = useCallback(() => {
    setStatsError('')
    return api
      .myStats()
      .then(setStats)
      .catch((e) => setStatsError(e.message))
  }, [])

  useEffect(() => {
    if (user) loadStats()
    else setStats(null)
  }, [user?.id, loadStats])

  // Al volver de Google, Supabase deja el token en la URL: la limpiamos y vamos a las estadísticas
  // (o a la configuración, si se fue a vincular Google desde ahí)
  useEffect(() => {
    if (user && /access_token|code=/.test(window.location.href)) {
      let to = 'estadisticas'
      try {
        to = sessionStorage.getItem('minia.afterLogin') || to
        sessionStorage.removeItem('minia.afterLogin')
      } catch {
        /* sin storage */
      }
      window.history.replaceState(null, '', window.location.pathname + '#/' + to)
      setRoute(to)
      if (to === 'configuracion') loadStats()
    }
  }, [user])

  // Con sesión iniciada el inicio no se muestra: siempre va a las estadísticas
  useEffect(() => {
    if (user && route === '') {
      window.history.replaceState(null, '', window.location.pathname + '#/estadisticas')
      setRoute('estadisticas')
    }
  }, [user, route])

  const isAdmin = Boolean(stats?.is_admin)
  let page
  if (route === '' && user !== null) page = <Loading />
  else if (route === 'entrar') page = user ? <Redirect to="estadisticas" /> : <Login />
  else if (route === 'estadisticas')
    page = user === undefined ? <Loading /> : user ? <MyStats stats={stats} error={statsError} reload={loadStats} /> : <Login next="estadisticas" />
  else if (route === 'admin')
    page =
      user === undefined || (user && !stats && !statsError) ? (
        <Loading />
      ) : !user ? (
        <Login next="admin" />
      ) : isAdmin ? (
        <Admin />
      ) : (
        <div className="page narrow">
          <div className="card empty-card">
            <h2>Solo para administradores</h2>
            <p className="muted">Tu cuenta no tiene acceso a este panel.</p>
            <button className="btn" onClick={() => go('estadisticas')}>Ver mis estadísticas</button>
          </div>
        </div>
      )
  else if (route === 'configuracion')
    page = user === undefined ? <Loading /> : user ? <Settings isAdmin={isAdmin} onChanged={loadStats} /> : <Login next="configuracion" />
  else if (route === 'contacto') page = <ContactPage user={user} profile={stats?.profile} />
  else if (route === 'terminos' || route === 'privacidad') page = <Legal doc={route} />
  else page = <Home user={user} stats={stats} />

  return (
    <div className="app">
      {api.MOCK && <div className="mock-banner">Modo de prueba: los datos son inventados.</div>}
      <Header route={route} user={user} stats={stats} isAdmin={isAdmin} />
      <main>{page}</main>
      <Footer />
    </div>
  )
}

function Redirect({ to }) {
  useEffect(() => go(to), [to])
  return null
}
