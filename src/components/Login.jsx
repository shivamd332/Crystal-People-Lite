import { useState } from 'react'
import { USERS } from '../users.js'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const u = USERS.find(
      (x) => x.username === username.trim().toLowerCase() && x.password === password,
    )
    if (!u) return setError('Invalid username or password')
    // never keep the password in session storage
    const { password: _pw, ...safe } = u
    onLogin(safe)
  }

  return (
    <div className="center">
      <form className="card narrow" onSubmit={submit}>
        <div className="brand big">
          <span className="logo">◆</span> Crystal People
        </div>
        <p className="muted">Monthly performance check-ins</p>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit">Sign in</button>
        <details className="demo">
          <summary>Demo credentials</summary>
          <p>Manager: <code>manager</code> / <code>manager123</code></p>
          <p>Employee: first name, e.g. <code>aarav</code> / <code>crystal123</code> (all 20 share this password)</p>
        </details>
      </form>
    </div>
  )
}
