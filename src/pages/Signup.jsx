import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import './Auth.css'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')

    if (password !== confirm) {
      setError("Passwords don't match.")
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    const { data, error } = await signUp(email, password, fullName)
    setSubmitting(false)

    if (error) {
      setError(error.message)
      return
    }

    if (data.session) {
      navigate('/dashboard', { replace: true })
    } else {
      setInfo('Account created. Check your email to confirm before signing in.')
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <Link to="/" className="brand">
          <span className="mk"></span>Billable
        </Link>
        <p className="sub">Create your account</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="fullName">Your name</label>
          <input
            id="fullName"
            type="text"
            placeholder="Jordan Avery"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <label htmlFor="email">Work email</label>
          <input
            id="email"
            type="email"
            placeholder="you@youragency.co.uk"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <label htmlFor="confirm">Confirm password</label>
          <input
            id="confirm"
            type="password"
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
          <button className="btn-auth" type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Sign up'}
          </button>
        </form>

        {error && <div className="error-note">{error}</div>}
        {info && <div className="info-note">{info}</div>}

        <span className="switch">
          Already have an account? <Link to="/login">Log in</Link>
        </span>
      </div>
    </div>
  )
}
