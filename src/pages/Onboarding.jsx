import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient.js'
import { useAuth } from '../context/AuthContext.jsx'
import './Auth.css'

export default function Onboarding() {
  const { refreshProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const inviteFromLink = searchParams.get('invite') || ''

  const [mode, setMode] = useState(inviteFromLink ? 'join' : 'create')
  const [agencyName, setAgencyName] = useState('')
  const [inviteToken, setInviteToken] = useState(inviteFromLink)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleCreate(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const { error } = await supabase.rpc('create_agency', { agency_name: agencyName })
    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    await refreshProfile()
    navigate('/dashboard', { replace: true })
  }

  async function handleJoin(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const { error } = await supabase.rpc('redeem_invite', { invite_token: inviteToken.trim() })
    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    await refreshProfile()
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">
          <span className="mk"></span>Billable
        </div>
        <p className="sub">One more step before your dashboard</p>

        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <button
            type="button"
            className="btn-auth"
            style={{
              margin: 0,
              background: mode === 'create' ? 'var(--ink)' : 'transparent',
              color: mode === 'create' ? 'var(--cream)' : 'var(--ink)',
              border: '1.5px solid var(--ink)',
            }}
            onClick={() => setMode('create')}
          >
            Create agency
          </button>
          <button
            type="button"
            className="btn-auth"
            style={{
              margin: 0,
              background: mode === 'join' ? 'var(--ink)' : 'transparent',
              color: mode === 'join' ? 'var(--cream)' : 'var(--ink)',
              border: '1.5px solid var(--ink)',
            }}
            onClick={() => setMode('join')}
          >
            I have an invite
          </button>
        </div>

        {mode === 'create' ? (
          <form onSubmit={handleCreate}>
            <label htmlFor="agencyName">Agency name</label>
            <input
              id="agencyName"
              type="text"
              placeholder="Your Agency Ltd"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              required
            />
            <button className="btn-auth" type="submit" disabled={submitting}>
              {submitting ? 'Creating…' : 'Create agency'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin}>
            <label htmlFor="inviteToken">Invite code</label>
            <input
              id="inviteToken"
              type="text"
              placeholder="Paste your invite code"
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              required
            />
            <button className="btn-auth" type="submit" disabled={submitting}>
              {submitting ? 'Joining…' : 'Join agency'}
            </button>
          </form>
        )}

        {error && <div className="error-note">{error}</div>}

        <span className="switch">
          Wrong account?{' '}
          <a
            href="/login"
            onClick={async (e) => {
              e.preventDefault()
              await signOut()
              navigate('/login', { replace: true })
            }}
          >
            Log out
          </a>
        </span>
      </div>
    </div>
  )
}
