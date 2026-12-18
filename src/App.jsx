import { useState } from 'react'
import Login from './components/Login.jsx'
import ManagerDashboard from './components/ManagerDashboard.jsx'
import EmployeeDashboard from './components/EmployeeDashboard.jsx'
import { supabaseConfigured } from './supabase.js'

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('cp_user'))
    } catch {
      return null
    }
  })

  const login = (u) => {
    sessionStorage.setItem('cp_user', JSON.stringify(u))
    setUser(u)
  }
  const logout = () => {
    sessionStorage.removeItem('cp_user')
    setUser(null)
  }

  if (!supabaseConfigured) {
    return (
      <div className="center">
        <div className="card narrow">
          <h2>Supabase is not configured</h2>
          <p>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see <code>.env.example</code>) and reload.</p>
        </div>
      </div>
    )
  }

  if (!user) return <Login onLogin={login} />

  return (
    <div>
      <header className="topbar">
        <div className="brand">
          <span className="logo">◆</span> Crystal People
        </div>
        <div className="who">
          <span>
            {user.name} · <em>{user.role}</em>
          </span>
          <button className="ghost" onClick={logout}>Sign out</button>
        </div>
      </header>
      <main className="page">
        {user.role === 'manager' ? <ManagerDashboard user={user} /> : <EmployeeDashboard user={user} />}
      </main>
    </div>
  )
}
