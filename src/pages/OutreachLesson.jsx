import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchMyProgress, upsertLessonProgress } from '../lib/data.js'
import './Lesson.css'

const LESSON_ID = 'outreach-sequence'
const TOTAL = 5

const REUSABLE_PROMPT = `Build a 5-touch outreach sequence for this candidate and role: [paste candidate profile summary and role brief here].

Rules:
1. Touch 1 must reference one specific, real detail from their profile, not a generic "I saw your profile".
2. Touches 2 to 4 must each add a genuinely new piece of information (team, comp, project specifics), never just "following up".
3. Touch 5 is a break-up message: a soft, low-pressure close, not a guilt trip.
4. Keep every touch under 60 words.

Return all 5 messages, labelled by touch number.`

const RULE_FRAGS = {
  1: 'Touch 1 opens with a specific detail from their profile. ',
  2: 'Touches 2 to 4 each add new information, never "just following up". ',
  3: 'Touch 5 is a genuine, low-pressure break-up message. ',
}

function copyText(text, setCopied) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })
    .catch(() => {})
}

export default function OutreachLesson() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stage, setStage] = useState(1)
  const hasStartedRef = useRef(false)

  useEffect(() => {
    if (!user) return
    fetchMyProgress(user.id, LESSON_ID)
      .then((progress) => {
        if (progress?.current_step && progress.status !== 'done') {
          hasStartedRef.current = true
          setStage(progress.current_step)
        }
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const [rushOpen, setRushOpen] = useState(false)
  const [rushCopied, setRushCopied] = useState(false)
  const [rushSaved, setRushSaved] = useState(false)

  const [chosen, setChosen] = useState(null)
  const answered = chosen !== null

  const [rulesAdded, setRulesAdded] = useState({ 1: false, 2: false, 3: false })
  const addedCount = Object.values(rulesAdded).filter(Boolean).length

  const [running, setRunning] = useState(false)
  const [ranOnce, setRanOnce] = useState(false)

  const [takeCopied, setTakeCopied] = useState(false)
  const [takeSaved, setTakeSaved] = useState(false)

  const satisfied = { 2: answered, 4: addedCount === 3, 5: ranOnce }

  function go(n) {
    if (n < 1 || n > TOTAL) return
    setStage(n)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (n > 1 && user) {
      const fields = { status: 'in_progress', current_step: n }
      if (!hasStartedRef.current) {
        hasStartedRef.current = true
        fields.started_at = new Date().toISOString()
      }
      upsertLessonProgress(user.id, LESSON_ID, fields).catch(() => {})
    }
  }

  function back() {
    if (stage > 1) go(stage - 1)
  }
  function next() {
    if (satisfied[stage] === false) return
    if (stage < TOTAL) go(stage + 1)
  }
  function navNext() {
    if (stage === TOTAL) {
      if (ranOnce) finish()
      return
    }
    next()
  }
  function predict(isRisky) {
    setChosen(isRisky ? 'B' : 'A')
  }
  function addRule(n) {
    if (rulesAdded[n]) return
    setRulesAdded((prev) => ({ ...prev, [n]: true }))
  }
  function runSequence() {
    setRunning(true)
    setTimeout(() => {
      setRunning(false)
      setRanOnce(true)
    }, 1800)
  }
  function finish() {
    if (user) {
      upsertLessonProgress(user.id, LESSON_ID, {
        status: 'done',
        current_step: TOTAL,
        completed_at: new Date().toISOString(),
      }).catch(() => {})
    }
    navigate('/dashboard')
  }

  const bChoiceRevealed = chosen === 'A'

  return (
    <div className="lesson-page">
      <div className="bar">
        <div className="bar-in">
          <Link to="/dashboard" className="brand">
            <span className="mk"></span>Billable
          </Link>
          <div className="progress">
            <i style={{ width: `${Math.round((stage / TOTAL) * 100)}%` }}></i>
          </div>
          <div className="step-count">
            Step {stage} of {TOTAL}
          </div>
        </div>
      </div>

      <div className="wrap">
        {/* 1 HOOK */}
        <section className={`stage ${stage === 1 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Claude for Recruiters · Lesson 5
          </div>
          <h1>One generic InMail gets ignored. A 5-touch sequence gets replies.</h1>
          <p className="big muted">
            Most outreach fails on touch 2, not touch 1 — because touch 2 is just touch 1 with "just
            following up!" added. By the end you'll build a sequence where every message earns its place.
          </p>
          <div className="card card-lime">
            <b>Fair warning:</b> a 5-touch sequence that just repeats the same message five times performs
            worse than a single good one. This lesson is about what actually changes between touches, and
            why.
          </div>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => go(2)}>
              Start →
            </button>
            <button className="rush-link" onClick={() => setRushOpen((v) => !v)}>
              In a rush? Just grab the prompt →
            </button>
          </div>

          <div className={`rush-panel ${rushOpen ? 'show' : ''}`}>
            <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 8 }}>
              5-touch outreach prompt, ready to use
            </div>
            <div className="takebox">{REUSABLE_PROMPT}</div>
            <button className="btn btn-lime" onClick={() => copyText(REUSABLE_PROMPT, setRushCopied)}>
              {rushCopied ? '✓ Copied' : 'Copy prompt'}
            </button>
            <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setRushSaved(true)}>
              ＋ Save to library
            </button>
            <div className={`saved-toast ${rushSaved ? 'show' : ''}`}>✓ Saved to Library → Outreach.</div>
            <p style={{ fontSize: '.88rem', color: 'var(--muted)', marginTop: 14 }}>
              Got what you need? You can go now. But the lesson teaches you <em>why</em> the structure works,
              so you can adapt it to any candidate. Worth it.
            </p>
          </div>
        </section>

        {/* 2 PREDICT */}
        <section className={`stage ${stage === 2 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>First, a gut check
          </div>
          <h2>A colleague's go-to opener. Good or risky?</h2>
          <p className="muted big">No teaching yet. Just go with your instinct.</p>
          <div className="demo-prompt">
            "Hi [Name], I have an exciting opportunity that might interest you — let me know if you'd like
            to chat!"
          </div>
          <div className="choices">
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'A' ? 'wrong' : ''}`}
              onClick={() => predict(false)}
            >
              <span className="key">A</span>Fine, it's short and polite
            </button>
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'B' || bChoiceRevealed ? 'correct' : ''}`}
              onClick={() => predict(true)}
            >
              <span className="key">B</span>Risky, it's indistinguishable from spam
            </button>
          </div>
          <div className={`verdict-note oops ${answered ? 'show' : ''}`}>
            <p>
              <b>Here's the catch:</b> "exciting opportunity" tells the reader nothing and could be sent to
              anyone. There's no evidence you read their profile. Good candidates get several of these a
              week and pattern-match it as spam in under a second. It feels efficient to template. It's
              actually the least efficient message you could send. Let's fix it.
            </p>
          </div>
          <div className="actions">
            <button className="btn btn-primary" disabled={!answered} onClick={() => go(3)}>
              I see it →
            </button>
          </div>
        </section>

        {/* 3 CORE IDEA */}
        <section className={`stage ${stage === 3 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>The core idea
          </div>
          <h2>Every touch needs a new reason to reply</h2>
          <p className="big">
            This is the one idea the whole lesson rests on. A sequence isn't five reminders, it's five
            separate reasons to say yes.
          </p>
          <div className="card">
            Send "just following up!" and you've given the reader zero new information, so their decision
            doesn't change, they still ignore it. Send a new, specific detail each time (a real project you
            noticed, the actual team they'd join, the comp range) and each touch is a fresh chance to land,
            not a repeat of one that already failed. <b>If a touch doesn't add new information, it's not
            worth sending.</b>
          </div>
          <p className="big muted">
            So the fix isn't persistence. It's a different angle each time. Next, you'll build the sequence
            yourself.
          </p>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => go(4)}>
              Build the sequence →
            </button>
          </div>
        </section>

        {/* 4 BUILD IT */}
        <section className={`stage ${stage === 4 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Build it yourself
          </div>
          <h2>Turn the generic opener into a real sequence</h2>
          <p className="muted big">
            Candidate: <em>Priya, Senior Backend Engineer, just shipped a migration to Kubernetes at her
            current company.</em> Add each piece and watch the sequence take shape.
          </p>
          <div className="builder">
            <span className="base">"Touch 1: "</span>
            {!rulesAdded[1] && <span className="ph">Hi Priya, exciting opportunity...</span>}
            {rulesAdded[1] && <span className="frag">{RULE_FRAGS[1]}</span>}
            {rulesAdded[2] && <span className="frag">{RULE_FRAGS[2]}</span>}
            {rulesAdded[3] && <span className="frag">{RULE_FRAGS[3]}</span>}
          </div>
          <div className="rules">
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[1] ? 'added' : ''}`} onClick={() => addRule(1)}>
                <span>Open touch 1 with one specific, real detail about them</span>
                <span className="add">{rulesAdded[1] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[1] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  "I saw your Kubernetes migration post" proves you read their profile, in a way "exciting
                  opportunity" never can. It's the single highest-leverage sentence in the whole sequence.
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[2] ? 'added' : ''}`} onClick={() => addRule(2)}>
                <span>Make touches 2 to 4 each add new information</span>
                <span className="add">{rulesAdded[2] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[2] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  "Just bumping this!" gives the reader no new reason to change their mind. "The team you'd
                  join just went fully remote" is genuinely new information that might change the answer.
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[3] ? 'added' : ''}`} onClick={() => addRule(3)}>
                <span>Close touch 5 as a genuine, low-pressure break-up</span>
                <span className="add">{rulesAdded[3] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[3] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  Break-up messages counter-intuitively get some of the best reply rates, because removing
                  the pressure to respond is itself what makes people respond. Guilt does the opposite.
                </p>
              </div>
            </div>
          </div>
          <div className={`verdict-note oops ${addedCount === 3 ? 'show' : ''}`}>
            <p>
              <b>That's a real 5-touch sequence, and you know why each touch earns its place.</b> Same rule
              every time: if it doesn't add something new, don't send it.
            </p>
          </div>
          <div className="actions">
            <button className="btn btn-primary" disabled={addedCount !== 3} onClick={() => go(5)}>
              Run it →
            </button>
          </div>
        </section>

        {/* 5 RUN IT + PAYOFF */}
        <section className={`stage ${stage === 5 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Your turn · real work
          </div>
          <h2>Send both sequences and compare</h2>
          <p className="muted big">
            In your own account this sends through your outreach tool. Here, hit run to see the difference.
          </p>
          <div className="spec-box">
            <b>GENERIC:</b> One message, repeated with "just following up!"
            <br />
            <b>YOUR SEQUENCE:</b> 5 touches, each with a new, specific reason to reply.
          </div>
          <div className="run-row">
            <button className="btn btn-lime" disabled={running} style={{ opacity: running ? 0.6 : 1 }} onClick={runSequence}>
              {running ? 'Sending…' : ranOnce ? '↻ Run again' : '▶ Send both sequences'}
            </button>
            {running && (
              <span className="timer">
                <span className="think">
                  <span className="spinner"></span>Tracking replies…
                </span>
              </span>
            )}
          </div>

          {ranOnce && !running && (
            <>
              <div className="payoff" style={{ paddingTop: 20 }}>
                <div className="vs-row">
                  <div className="vs-cell">
                    <div className="l">Generic, repeated</div>
                    <div className="t">3% reply</div>
                  </div>
                  <div className="vs-cell">
                    <div className="l">Your 5-touch</div>
                    <div className="t">22% reply</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <b>Who replied and why:</b> Priya replied to touch 3, specifically because it mentioned her
                team going remote, something the generic version never could have surfaced. The specific
                detail did the work the "exciting opportunity" line never does.
              </div>

              <div className="keep-card">
                <h3>✦ Your takeaway: everything from this lesson</h3>
                <p>
                  Copy the reusable prompt and use it today in Claude, Copilot, Gemini, whatever your team
                  has, for any candidate.
                </p>
                <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 8 }}>
                  The full 5-touch outreach prompt
                </div>
                <div className="takebox">{REUSABLE_PROMPT}</div>
                <button className="btn btn-lime" onClick={() => copyText(REUSABLE_PROMPT, setTakeCopied)}>
                  {takeCopied ? '✓ Copied' : 'Copy the full prompt'}
                </button>
                <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setTakeSaved(true)}>
                  ＋ Save to my library
                </button>
                <div className={`saved-toast ${takeSaved ? 'show' : ''}`}>✓ Saved to Library → Outreach.</div>

                <div style={{ borderTop: '1px solid #2a2a26', marginTop: 20, paddingTop: 18 }}>
                  <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 10 }}>
                    The one thing to remember
                  </div>
                  <p style={{ color: '#e8e6de', fontSize: '.95rem', margin: 0 }}>
                    <b>If a touch doesn't add new information, don't send it.</b> Five reasons to reply beats
                    one reason repeated five times.
                  </p>
                </div>
              </div>

              <div className="actions">
                <button className="btn btn-primary" onClick={finish}>
                  Complete lesson →
                </button>
                <button className="btn btn-ghost" onClick={() => go(1)}>
                  Replay
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      <div className="navbar">
        <div className="navbar-in">
          <button className="nav-btn" style={{ visibility: stage === 1 ? 'hidden' : 'visible' }} onClick={back}>
            ← Back
          </button>
          <div className="nav-dots">
            {Array.from({ length: TOTAL }, (_, i) => i + 1).map((i) => (
              <button
                key={i}
                className={`d ${i < stage ? 'done' : ''} ${i === stage ? 'here' : ''}`}
                title={`Step ${i}`}
                onClick={() => go(i)}
              ></button>
            ))}
          </div>
          <button
            className={`nav-btn nav-fwd ${satisfied[stage] === false ? 'nav-locked' : ''}`}
            onClick={navNext}
          >
            {stage === TOTAL ? (ranOnce ? 'Finish' : 'Run first') : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  )
}
