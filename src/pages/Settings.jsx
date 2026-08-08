import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient.js'
import { useAuth } from '../context/AuthContext.jsx'
import './Auth.css'

export default function Settings() {
  const { user, profile, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [jobTitle, setJobTitle] = useState(profile?.job_title || '')
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaved(false)
    setSubmitting(true)

    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, job_title: jobTitle })
      .eq('id', user.id)

    setSubmitting(false)

    if (error) {
      setError(error.message)
      return
    }

    await refreshProfile()
    setSaved(true)
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <Link to="/dashboard" className="brand">
          <span className="mk"></span>Billable
        </Link>
        <p className="sub">Your profile</p>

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
          <label htmlFor="jobTitle">Job title</label>
          <input
            id="jobTitle"
            type="text"
            placeholder="360 Consultant"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
          <button className="btn-auth" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save changes'}
          </button>
        </form>

        {error && <div className="error-note">{error}</div>}
        {saved && <div className="info-note">✓ Saved.</div>}

        <span className="switch">
          <Link to="/dashboard">← Back to dashboard</Link>
        </span>
      </div>
    </div>
  )
}
