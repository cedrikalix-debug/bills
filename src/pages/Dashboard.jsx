import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchTeamWithProgress,
  fetchPendingInvites,
  createInvite,
  fetchPublishedLessons,
  assignLessonToTeam,
  fetchMyAssignments,
  startCheckout,
} from '../lib/data.js'

const PLAN_PRICES = {
  desk: { label: 'Desk', priceId: 'price_1U30EI6nBzbH0n4wCMnr5zXm' },
  agency: { label: 'Agency', priceId: 'price_1U30Eb6nBzbH0n4wgJEFUJvp' },
}
import { BUILT_LESSON_IDS } from './LessonRouter.jsx'
import './Dashboard.css'

function initialsFromName(name, email) {
  const source = name || email
  if (!source) return '?'
  return source.slice(0, 2).toUpperCase()
}

export default function Dashboard() {
  const { user, profile, agency, isSubscribed, signOut, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState('dashboard')

  const isOwner = profile?.role === 'owner'
  const agencyId = profile?.agency_id

  const [checkoutBusy, setCheckoutBusy] = useState(null)
  const checkoutStatus = searchParams.get('checkout')

  useEffect(() => {
    if (checkoutStatus) {
      setView('billing')
      refreshProfile()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [team, setTeam] = useState([])
  const [teamLoading, setTeamLoading] = useState(true)

  const [invites, setInvites] = useState([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteBusy, setInviteBusy] = useState(false)
  const [lastInviteLink, setLastInviteLink] = useState('')

  const [lessons, setLessons] = useState([])
  const [assignBusy, setAssignBusy] = useState(false)
  const [assignMsg, setAssignMsg] = useState('')

  const [myTasks, setMyTasks] = useState([])
  const [tasksLoading, setTasksLoading] = useState(true)

  useEffect(() => {
    if (!agencyId) return
    setTeamLoading(true)
    fetchTeamWithProgress(agencyId)
      .then(setTeam)
      .catch((e) => console.error(e))
      .finally(() => setTeamLoading(false))
  }, [agencyId, view])

  useEffect(() => {
    if (!agencyId || !isOwner) return
    fetchPendingInvites(agencyId).then(setInvites).catch((e) => console.error(e))
  }, [agencyId, isOwner, view])

  useEffect(() => {
    fetchPublishedLessons().then(setLessons).catch((e) => console.error(e))
  }, [view])

  useEffect(() => {
    if (!user) return
    setTasksLoading(true)
    fetchMyAssignments(user.id)
      .then(setMyTasks)
      .catch((e) => console.error(e))
      .finally(() => setTasksLoading(false))
  }, [user, view])

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  async function handleInvite(e) {
    e.preventDefault()
    setInviteBusy(true)
    try {
      const invite = await createInvite(agencyId, inviteEmail, user.id)
      setInviteEmail('')
      setLastInviteLink(`${window.location.origin}/onboarding?invite=${invite.token}`)
      const updated = await fetchPendingInvites(agencyId)
      setInvites(updated)
    } catch (err) {
      alert(err.message)
    } finally {
      setInviteBusy(false)
    }
  }

  async function handleUpgrade(planKey) {
    setCheckoutBusy(planKey)
    try {
      const url = await startCheckout(PLAN_PRICES[planKey].priceId)
      window.location.href = url
    } catch (err) {
      alert(err.message)
      setCheckoutBusy(null)
    }
  }

  async function handleAssign(lessonId) {
    if (!team.length) return
    setAssignBusy(true)
    setAssignMsg('')
    try {
      await assignLessonToTeam(
        agencyId,
        lessonId,
        team.map((t) => t.id),
        user.id
      )
      setAssignMsg('Assigned to your whole team.')
    } catch (err) {
      setAssignMsg(err.message)
    } finally {
      setAssignBusy(false)
    }
  }

  const totalLessons = lessons.length
  function completedCount(person) {
    return person.progress.filter((p) => p.status === 'done').length
  }
  function isActive(person) {
    return person.progress.some((p) => p.status === 'in_progress' || p.status === 'done')
  }
  const trainedCount = team.filter((t) => totalLessons > 0 && completedCount(t) === totalLessons).length
  const activeCount = team.filter(isActive).length

  return (
    <div className="platform">
      <div className="app">
        <aside className="side">
          <Link to="/" className="brand">
            <span className="mk"></span>Billable
          </Link>

          <div className="nav-lbl">Manager</div>
          <button
            className={`nav-item ${view === 'dashboard' ? 'active' : ''}`}
            onClick={() => setView('dashboard')}
          >
            Dashboard
          </button>
          <button
            className={`nav-item ${view === 'library' ? 'active' : ''}`}
            onClick={() => setView('library')}
          >
            Content Library
          </button>
          {isOwner && (
            <button
              className={`nav-item ${view === 'billing' ? 'active' : ''}`}
              onClick={() => setView('billing')}
            >
              Billing
            </button>
          )}

          <div className="nav-lbl">Employee</div>
          <button
            className={`nav-item ${view === 'employee' ? 'active' : ''}`}
            onClick={() => setView('employee')}
          >
            My Learning
          </button>

          <div className="side-foot">
            <div className="avatar">{initialsFromName(profile?.full_name, user?.email)}</div>
            <div className="side-foot-info">
              <div className="em">{profile?.full_name || user?.email}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to="/settings" className="lo">
                  Edit profile
                </Link>
                <button className="lo" onClick={handleLogout}>
                  Log out
                </button>
              </div>
            </div>
          </div>
        </aside>

        <main className="main">
          {view !== 'billing' && !isSubscribed && (
            <div className="hint" style={{ background: 'var(--lime)' }}>
              ✦{' '}
              <span>
                {isOwner ? (
                  <>
                    Your agency isn't subscribed yet — inviting teammates and assigning training are locked
                    until you do.{' '}
                    <button
                      onClick={() => setView('billing')}
                      style={{ textDecoration: 'underline', fontWeight: 700 }}
                    >
                      Subscribe now →
                    </button>
                  </>
                ) : (
                  "Your agency hasn't subscribed yet — ask your manager to set up billing before training is unlocked."
                )}
              </span>
            </div>
          )}

          {view === 'dashboard' && (
            <section>
              <div className="page-head">
                <div>
                  <h1>Team adoption</h1>
                  <p>How your desk is picking up AI, and what it's giving back.</p>
                </div>
                {isOwner && (
                  <button className="btn btn-primary" onClick={() => setView('library')}>
                    + Assign training
                  </button>
                )}
              </div>

              <div className="stats">
                <div className="stat accent-l">
                  <div className="lbl">Team size</div>
                  <div className="val">{team.length}</div>
                  <div className="delta up">in your agency</div>
                </div>
                <div className="stat">
                  <div className="lbl">Fully trained</div>
                  <div className="val">
                    {trainedCount}
                    <small>/{team.length}</small>
                  </div>
                </div>
                <div className="stat accent-v">
                  <div className="lbl">Active on lessons</div>
                  <div className="val">
                    {activeCount}
                    <small>/{team.length}</small>
                  </div>
                </div>
              </div>

              <div className="grid2">
                <div className="panel">
                  <div className="panel-head">
                    <h3>Your team</h3>
                  </div>
                  {teamLoading && (
                    <div style={{ padding: 22, color: 'var(--muted)' }}>Loading…</div>
                  )}
                  {!teamLoading && team.length === 0 && (
                    <div style={{ padding: 22, color: 'var(--muted)' }}>
                      Just you so far — invite your team to get started.
                    </div>
                  )}
                  {team.map((person) => {
                    const done = completedCount(person)
                    const active = isActive(person)
                    const allDone = totalLessons > 0 && done === totalLessons
                    const pct = totalLessons > 0 ? Math.round((done / totalLessons) * 100) : 0
                    return (
                      <div className="trow" key={person.id}>
                        <div className="person">
                          <div className="avatar" style={{ background: 'var(--violet)' }}>
                            {initialsFromName(person.full_name, null)}
                          </div>
                          <div>
                            <div className="nm">{person.full_name || 'Unnamed teammate'}</div>
                            <div className="rl">{person.job_title || person.role}</div>
                          </div>
                        </div>
                        <div>
                          <div className={`prog ${allDone ? 'hi' : ''}`}>
                            <i style={{ width: `${pct}%` }}></i>
                          </div>
                          <div className="prog-lbl">
                            {totalLessons > 0 ? `${done} of ${totalLessons} lessons` : 'No lessons yet'}
                          </div>
                        </div>
                        <span className={`pill ${allDone ? 'done' : active ? 'active' : 'idle'}`}>
                          {allDone ? 'Adopted' : active ? 'Active' : 'Not started'}
                        </span>
                      </div>
                    )
                  })}
                </div>

                <div className="panel">
                  <div className="panel-head">
                    <h3>Invite your team</h3>
                  </div>
                  {isOwner && !isSubscribed ? (
                    <div style={{ padding: 22, color: 'var(--muted)', fontSize: '.9rem' }}>
                      Subscribe to invite teammates.{' '}
                      <button
                        onClick={() => setView('billing')}
                        style={{ textDecoration: 'underline', fontWeight: 700, color: 'var(--violet)' }}
                      >
                        Go to Billing →
                      </button>
                    </div>
                  ) : isOwner ? (
                    <div style={{ padding: 22 }}>
                      <form onSubmit={handleInvite} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                        <input
                          type="email"
                          placeholder="teammate@youragency.co.uk"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          required
                          style={{
                            flexGrow: 1,
                            padding: '9px 12px',
                            borderRadius: 8,
                            border: '1.5px solid var(--line-d)',
                            fontFamily: 'var(--body)',
                            fontSize: '.88rem',
                          }}
                        />
                        <button className="btn btn-primary" type="submit" disabled={inviteBusy}>
                          {inviteBusy ? '…' : 'Invite'}
                        </button>
                      </form>

                      {lastInviteLink && (
                        <div
                          style={{
                            fontSize: '.8rem',
                            wordBreak: 'break-all',
                            background: 'var(--cream)',
                            border: '1px dashed var(--line-d)',
                            borderRadius: 8,
                            padding: 10,
                            marginBottom: 16,
                          }}
                        >
                          Share this link: {lastInviteLink}
                        </div>
                      )}

                      {invites.length > 0 && (
                        <div>
                          <div style={{ fontSize: '.76rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600, marginBottom: 8 }}>
                            Pending invites
                          </div>
                          {invites.map((inv) => (
                            <div key={inv.id} style={{ fontSize: '.85rem', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                              {inv.email || 'No email set'}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ padding: 22, color: 'var(--muted)', fontSize: '.9rem' }}>
                      Only the agency owner can invite teammates.
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {view === 'employee' && (
            <section>
              <div className="page-head">
                <div>
                  <h1>My learning</h1>
                  <p>Training and workflows assigned to you.</p>
                </div>
                <Link to="/learning" className="btn btn-lime">
                  Open full learning platform →
                </Link>
              </div>

              {tasksLoading && <div style={{ color: 'var(--muted)' }}>Loading…</div>}
              {!tasksLoading && myTasks.length === 0 && (
                <div className="hint">
                  ✦ <span>Nothing assigned yet. Check back once your manager assigns training.</span>
                </div>
              )}

              <div className="assign-grid">
                {myTasks.map((task) => (
                  <div className={`task-card ${task.progress?.status === 'done' ? 'done' : ''}`} key={task.id}>
                    <div className="top">
                      <span className="tag" style={{ textTransform: 'capitalize' }}>{task.kind}</span>
                      {task.progress?.status === 'done' ? (
                        <span style={{ fontSize: '.8rem', color: 'var(--muted)', fontWeight: 600 }}>✓ Done</span>
                      ) : (
                        <span style={{ fontSize: '.8rem', color: 'var(--good)', fontWeight: 600 }}>● Assigned</span>
                      )}
                    </div>
                    <h4>{task.title}</h4>
                    <p>{task.description}</p>
                    <div className="foot">
                      <span className="meta">
                        {task.est_minutes ? `~${task.est_minutes} min · ` : ''}
                        {task.time_saved_label}
                      </span>
                      {BUILT_LESSON_IDS.includes(task.id) ? (
                        <Link to={`/lesson/${task.id}`} className="mini-btn go">
                          {task.progress?.status === 'done' ? 'Re-open' : task.progress?.status === 'in_progress' ? 'Resume →' : 'Start →'}
                        </Link>
                      ) : (
                        <button className="mini-btn" disabled>
                          Coming soon
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {view === 'library' && (
            <section>
              <div className="page-head">
                <div>
                  <h1>Content library</h1>
                  <p>Real, published lessons your team can be assigned.</p>
                </div>
              </div>

              {assignMsg && <div className="hint">✦ <span>{assignMsg}</span></div>}

              <div className="lib-grid">
                {lessons.map((lesson) => (
                  <div className="lib-card" key={lesson.id}>
                    <span className="kind">
                      <span className={`dot ${lesson.kind === 'training' ? 'train' : lesson.kind === 'workflow' ? 'flow' : 'prompt'}`}></span>
                      {lesson.kind}
                    </span>
                    <h4>{lesson.title}</h4>
                    <p>{lesson.description}</p>
                    <div className="cardfoot">
                      <span className="save">{lesson.time_saved_label}</span>
                      {isOwner && isSubscribed ? (
                        <button className="assign-b" disabled={assignBusy} onClick={() => handleAssign(lesson.id)}>
                          Assign to team →
                        </button>
                      ) : isOwner ? (
                        <button className="assign-b" onClick={() => setView('billing')}>
                          Subscribe to assign →
                        </button>
                      ) : (
                        <span className="save" style={{ color: 'var(--muted)' }}>
                          Owner-only
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {['5-touch outreach sequence', 'Notes → client submission'].map((title) => (
                  <div className="lib-card" style={{ opacity: 0.6 }} key={title}>
                    <span className="kind">
                      <span className="dot prompt"></span>Coming soon
                    </span>
                    <h4>{title}</h4>
                    <p>Not built yet — this is a placeholder for what's next in the library.</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {view === 'billing' && isOwner && (
            <section>
              <div className="page-head">
                <div>
                  <h1>Billing</h1>
                  <p>Manage your agency's subscription.</p>
                </div>
              </div>

              {checkoutStatus === 'success' && (
                <div className="hint">
                  ✦ <span>Payment received — thank you! It can take a few seconds for your plan to update below.</span>
                </div>
              )}
              {checkoutStatus === 'cancelled' && (
                <div className="hint" style={{ background: 'var(--cream)' }}>
                  <span>Checkout was cancelled — no charge was made.</span>
                </div>
              )}

              {agency?.plan && agency?.subscription_status === 'active' ? (
                <div className="dash-card" style={{ maxWidth: 460 }}>
                  <div className="lbl">Current plan</div>
                  <div className="val" style={{ textTransform: 'capitalize' }}>
                    {agency.plan} · {agency.seats} seats
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '.85rem', marginTop: 8 }}>
                    Status: {agency.subscription_status}
                  </p>
                </div>
              ) : (
                <div className="assign-grid">
                  <div className="task-card">
                    <h4>Desk — £39/seat/mo</h4>
                    <p>For a single desk getting started. Min 5 seats.</p>
                    <div className="foot">
                      <span className="meta" />
                      <button
                        className="mini-btn go"
                        disabled={checkoutBusy !== null}
                        onClick={() => handleUpgrade('desk')}
                      >
                        {checkoutBusy === 'desk' ? 'Redirecting…' : 'Subscribe →'}
                      </button>
                    </div>
                  </div>
                  <div className="task-card">
                    <h4>Agency — £59/seat/mo</h4>
                    <p>For the whole floor. Where most agencies land.</p>
                    <div className="foot">
                      <span className="meta" />
                      <button
                        className="mini-btn go"
                        disabled={checkoutBusy !== null}
                        onClick={() => handleUpgrade('agency')}
                      >
                        {checkoutBusy === 'agency' ? 'Redirecting…' : 'Subscribe →'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
