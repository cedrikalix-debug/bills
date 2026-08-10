import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchMyProgress, upsertLessonProgress } from '../lib/data.js'
import './Lesson.css'

const LESSON_ID = 'notes-submission'
const TOTAL = 5

const REUSABLE_PROMPT = `Turn these interview notes into a client-ready submission: [paste your interview notes and the client's requirements here].

Rules:
1. Map each point directly to one of the client's stated requirements, not a generic skills list.
2. For each point, quote a real example or story from the notes, not just an adjective.
3. End with clear availability and salary expectation so the client can act immediately.
4. Do not state anything the notes don't actually say.

Return the final submission, ready to send.`

const RULE_FRAGS = {
  1: 'Map each point to one of the client\'s 4 requirements. ',
  2: 'Quote the real example behind each point. ',
  3: 'End with availability and salary expectation. ',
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

export default function SubmissionLesson() {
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
  function runSubmission() {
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
            <span className="dot"></span>Claude for Recruiters · Lesson 6
          </div>
          <h1>Turn messy interview notes into a submission a client actually reads.</h1>
          <p className="big muted">
            A vague submission forces the client to trust you blindly, which is a bad position for both of
            you. By the end you'll write submissions specific enough that clients can make a real decision
            from them, fast.
          </p>
          <div className="card card-lime">
            <b>Fair warning:</b> "great candidate, comes recommended, happy to discuss" describes literally
            anyone. This lesson is about the structure that makes a submission actually decision-ready.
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
              Notes-to-submission prompt, ready to use
            </div>
            <div className="takebox">{REUSABLE_PROMPT}</div>
            <button className="btn btn-lime" onClick={() => copyText(REUSABLE_PROMPT, setRushCopied)}>
              {rushCopied ? '✓ Copied' : 'Copy prompt'}
            </button>
            <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setRushSaved(true)}>
              ＋ Save to library
            </button>
            <div className={`saved-toast ${rushSaved ? 'show' : ''}`}>✓ Saved to Library → Writing.</div>
            <p style={{ fontSize: '.88rem', color: 'var(--muted)', marginTop: 14 }}>
              Got what you need? You can go now. But the lesson teaches you <em>why</em> it works, so you can
              adapt it to any candidate. Worth it.
            </p>
          </div>
        </section>

        {/* 2 PREDICT */}
        <section className={`stage ${stage === 2 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>First, a gut check
          </div>
          <h2>A colleague's go-to submission line. Good or risky?</h2>
          <p className="muted big">No teaching yet. Just go with your instinct.</p>
          <div className="demo-prompt">
            "Great candidate, strong experience, comes highly recommended. Happy to discuss further if
            you're interested."
          </div>
          <div className="choices">
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'A' ? 'wrong' : ''}`}
              onClick={() => predict(false)}
            >
              <span className="key">A</span>Fine, it's a positive, confident summary
            </button>
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'B' || bChoiceRevealed ? 'correct' : ''}`}
              onClick={() => predict(true)}
            >
              <span className="key">B</span>Risky, it gives the client nothing to decide on
            </button>
          </div>
          <div className={`verdict-note oops ${answered ? 'show' : ''}`}>
            <p>
              <b>Here's the catch:</b> that line could describe any candidate you've ever submitted. It
              contains zero evidence tied to what this specific client actually asked for. The client can't
              act on it, so they either trust you blindly or come back with questions you already had the
              answers to, costing you a day. Let's fix it.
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
          <h2>A submission is only as useful as its evidence</h2>
          <p className="big">
            This is the one idea the whole lesson rests on. The client isn't asking "is this person good?".
            They're asking "does this person meet what I actually need?".
          </p>
          <div className="card">
            Vague praise like "strong experience" answers a question nobody asked. Map each point straight to
            one of the client's stated requirements, with a real example behind it, and you've answered the
            question they're actually holding. <b>Evidence tied to their spec is what turns a submission
            into a decision they can make today.</b>
          </div>
          <p className="big muted">
            So the fix isn't more enthusiasm. It's more evidence, mapped to their exact requirements. Next,
            you'll rebuild the submission yourself.
          </p>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => go(4)}>
              Build the submission →
            </button>
          </div>
        </section>

        {/* 4 BUILD IT */}
        <section className={`stage ${stage === 4 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Build it yourself
          </div>
          <h2>Turn vague praise into a decision-ready submission</h2>
          <p className="muted big">
            Client requirement: <em>"3+ years managing enterprise accounts."</em> Add each piece and watch
            the submission earn its keep.
          </p>
          <div className="builder">
            <span className="base">"</span>
            {!rulesAdded[1] && <span className="ph">Great candidate, strong experience...</span>}
            {rulesAdded[1] && <span className="frag">{RULE_FRAGS[1]}</span>}
            {rulesAdded[2] && <span className="frag">{RULE_FRAGS[2]}</span>}
            {rulesAdded[3] && <span className="frag">{RULE_FRAGS[3]}</span>}
            <span className="base">"</span>
          </div>
          <div className="rules">
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[1] ? 'added' : ''}`} onClick={() => addRule(1)}>
                <span>Map each point to one of the client's stated requirements</span>
                <span className="add">{rulesAdded[1] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[1] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  A generic skills list makes the client do the matching themselves. Structuring the
                  submission around their exact requirements does the matching for them, which is the actual
                  job of a submission.
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[2] ? 'added' : ''}`} onClick={() => addRule(2)}>
                <span>Quote the real example behind every point</span>
                <span className="add">{rulesAdded[2] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[2] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  "Managed enterprise accounts" is a claim. "Ran a £2M portfolio across 12 accounts for 4
                  years" is evidence. Evidence is what lets a client trust the submission without a follow-up
                  call.
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[3] ? 'added' : ''}`} onClick={() => addRule(3)}>
                <span>End with availability and salary expectation</span>
                <span className="add">{rulesAdded[3] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[3] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  Without this, a client who's ready to move has to come back and ask, costing you a full
                  round trip. Stating it upfront lets a decision-ready client book the interview immediately.
                </p>
              </div>
            </div>
          </div>
          <div className={`verdict-note oops ${addedCount === 3 ? 'show' : ''}`}>
            <p>
              <b>That's a decision-ready submission, and you know why each piece earns its place.</b> Same
              rule every time: evidence mapped to their spec beats confidence about the candidate.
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
          <h2>Send both submissions and compare</h2>
          <p className="muted big">
            In your own account this sends to your client. Here, hit run to see the difference structure
            makes.
          </p>
          <div className="spec-box">
            <b>VAGUE VERSION:</b> "Great candidate, strong experience, comes recommended."
            <br />
            <b>YOUR VERSION:</b> Mapped to spec, evidence-backed, availability stated.
          </div>
          <div className="run-row">
            <button className="btn btn-lime" disabled={running} style={{ opacity: running ? 0.6 : 1 }} onClick={runSubmission}>
              {running ? 'Sending…' : ranOnce ? '↻ Run again' : '▶ Send both versions'}
            </button>
            {running && (
              <span className="timer">
                <span className="think">
                  <span className="spinner"></span>Waiting on the client…
                </span>
              </span>
            )}
          </div>

          {ranOnce && !running && (
            <>
              <div className="payoff" style={{ paddingTop: 20 }}>
                <div className="vs-row">
                  <div className="vs-cell">
                    <div className="l">Vague version</div>
                    <div className="t">3 days</div>
                  </div>
                  <div className="vs-cell">
                    <div className="l">Your version</div>
                    <div className="t">Same day</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <b>What changed:</b> the client's first reply to the vague version was "can you tell me more
                about their enterprise account experience?" — a question your structured version already
                answered, so that version went straight to an interview booking instead.
              </div>

              <div className="keep-card">
                <h3>✦ Your takeaway: everything from this lesson</h3>
                <p>
                  Copy the reusable prompt and use it today in Claude, Copilot, Gemini, whatever your team
                  has, on any candidate.
                </p>
                <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 8 }}>
                  The full notes-to-submission prompt
                </div>
                <div className="takebox">{REUSABLE_PROMPT}</div>
                <button className="btn btn-lime" onClick={() => copyText(REUSABLE_PROMPT, setTakeCopied)}>
                  {takeCopied ? '✓ Copied' : 'Copy the full prompt'}
                </button>
                <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setTakeSaved(true)}>
                  ＋ Save to my library
                </button>
                <div className={`saved-toast ${takeSaved ? 'show' : ''}`}>✓ Saved to Library → Writing.</div>

                <div style={{ borderTop: '1px solid #2a2a26', marginTop: 20, paddingTop: 18 }}>
                  <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 10 }}>
                    The one thing to remember
                  </div>
                  <p style={{ color: '#e8e6de', fontSize: '.95rem', margin: 0 }}>
                    <b>Evidence mapped to their spec beats confidence about the candidate.</b> A submission's
                    job is to let the client decide, not to reassure them.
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
