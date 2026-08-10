import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchMyProgress, upsertLessonProgress } from '../lib/data.js'
import './Lesson.css'

const LESSON_ID = 'job-advert'
const TOTAL = 5

const REUSABLE_PROMPT = `Turn this job brief into a compliant, specific job advert: [paste the brief here].

Rules:
1. Replace any age-coded or personality-coded language ("young", "energetic", "dynamic") with a specific, measurable job requirement instead.
2. Use neutral, inclusive phrasing throughout (e.g. "they/their", "the successful candidate").
3. State the actual salary band, not "competitive salary".
4. Describe the work, never the person.

Return the final advert, ready to post.`

const RULE_FRAGS = {
  1: 'Swap "energetic, dynamic self-starter" for a specific measurable requirement. ',
  2: 'Use "they/their" and "the successful candidate" throughout. ',
  3: 'State the real salary band: £32,000–£38,000. ',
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

export default function JobAdvertLesson() {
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
  function runAdvert() {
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
            <span className="dot"></span>Claude for Recruiters · Lesson 4
          </div>
          <h1>Turn a rough brief into an advert that's compliant and actually gets applies.</h1>
          <p className="big muted">
            Most job adverts quietly discriminate without anyone noticing, and it costs real applies. By the
            end you'll write adverts that are legally safer <em>and</em> convert better, because it turns out
            those are the same fix.
          </p>
          <div className="card card-lime">
            <b>Fair warning:</b> phrases like "energetic, dynamic team" feel harmless but are classic
            age-discrimination red flags under UK employment law. This lesson shows you what to write
            instead, and why it works better anyway.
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
              Brief-to-advert prompt, ready to use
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
              Got what you need? You can go now. But the lesson teaches you <em>why</em> each fix matters, so
              you can spot the same issues yourself next time. Worth it.
            </p>
          </div>
        </section>

        {/* 2 PREDICT */}
        <section className={`stage ${stage === 2 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>First, a gut check
          </div>
          <h2>A colleague writes adverts like this. Good or risky?</h2>
          <p className="muted big">No teaching yet. Just go with your instinct.</p>
          <div className="demo-prompt">
            "We're looking for a dynamic, energetic salesperson to join our young, fast-paced team. He will
            be responsible for hitting targets and building client relationships."
          </div>
          <div className="choices">
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'A' ? 'wrong' : ''}`}
              onClick={() => predict(false)}
            >
              <span className="key">A</span>Fine, it's just enthusiastic language
            </button>
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'B' || bChoiceRevealed ? 'correct' : ''}`}
              onClick={() => predict(true)}
            >
              <span className="key">B</span>Risky — this has real legal and performance problems
            </button>
          </div>
          <div className={`verdict-note oops ${answered ? 'show' : ''}`}>
            <p>
              <b>Here's the catch:</b> "dynamic, energetic, young team" reads as coded language for "we want
              someone in their twenties", which is age discrimination under the Equality Act 2010, whether or
              not it was meant that way. "He will be" excludes anyone who isn't assumed male before they've
              even applied. Neither describes the actual job. Let's fix both problems with one method.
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
          <h2>Describe the work, never the person</h2>
          <p className="big">
            This is the one idea the whole lesson rests on, and it fixes compliance and conversion at the
            same time.
          </p>
          <div className="card">
            "Energetic" and "dynamic" describe a personality, not a job, so they can only be read as a
            description of who you imagine in the role, which is exactly what discrimination law targets.
            Describe the actual work instead ("manage a 40-call daily desk", "hit £15k monthly GP") and
            you've made a legal problem disappear and given a candidate something concrete to self-select
            against. <b>Specific, job-related criteria are the fix for both problems at once.</b>
          </div>
          <p className="big muted">
            So the fix isn't softer language. It's replacing vibes with facts. Next, you'll rewrite the risky
            advert yourself.
          </p>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => go(4)}>
              Rewrite it →
            </button>
          </div>
        </section>

        {/* 4 BUILD IT */}
        <section className={`stage ${stage === 4 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Build it yourself
          </div>
          <h2>Turn the risky advert into a compliant one</h2>
          <p className="muted big">
            Start with the risky line. Add each fix and watch the legal risk (and the vagueness) disappear.
          </p>
          <div className="builder">
            <span className="base">"We're looking for a </span>
            {!rulesAdded[1] && <span className="ph">dynamic, energetic salesperson</span>}
            {rulesAdded[1] && <span className="frag">{RULE_FRAGS[1]}</span>}
            <span className="base">to join our team. </span>
            {rulesAdded[2] && <span className="frag">{RULE_FRAGS[2]}</span>}
            {rulesAdded[3] && <span className="frag">{RULE_FRAGS[3]}</span>}
            <span className="base">"</span>
          </div>
          <div className="rules">
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[1] ? 'added' : ''}`} onClick={() => addRule(1)}>
                <span>Replace personality-coded language with a measurable requirement</span>
                <span className="add">{rulesAdded[1] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[1] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  "Energetic" can't be assessed on a CV, so it silently becomes a proxy for age or appearance
                  instead. A measurable requirement like "manage a 40-call daily desk" can be honestly
                  assessed against anyone's actual experience.
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[2] ? 'added' : ''}`} onClick={() => addRule(2)}>
                <span>Switch to neutral, inclusive pronouns throughout</span>
                <span className="add">{rulesAdded[2] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[2] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  "He will be responsible for..." signals, even unintentionally, who the role is "really" for.
                  "They" and "the successful candidate" describe the job without assuming anything about who
                  fills it.
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[3] ? 'added' : ''}`} onClick={() => addRule(3)}>
                <span>State the real salary band instead of "competitive salary"</span>
                <span className="add">{rulesAdded[3] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[3] ? 'show' : ''}`}>
                <div className="why-h">Why this works</div>
                <p>
                  "Competitive" tells a candidate nothing and reads as evasive. A stated range filters in
                  people who'd actually accept the role and filters out a wasted interview for both sides.
                </p>
              </div>
            </div>
          </div>
          <div className={`verdict-note oops ${addedCount === 3 ? 'show' : ''}`}>
            <p>
              <b>That's a compliant, specific advert, and you know why each fix matters.</b> Same pattern
              every time: if a phrase describes a person rather than the job, replace it with something you
              could point to on a CV.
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
          <h2>Post both versions and compare</h2>
          <p className="muted big">
            In your own account this posts to your job boards. Here, hit run to see the difference a rewrite
            makes.
          </p>
          <div className="spec-box">
            <b>RISKY VERSION:</b> "Dynamic, energetic salesperson, young team, he will hit targets."
            <br />
            <b>YOUR VERSION:</b> Specific requirements, neutral pronouns, real salary band.
          </div>
          <div className="run-row">
            <button className="btn btn-lime" disabled={running} style={{ opacity: running ? 0.6 : 1 }} onClick={runAdvert}>
              {running ? 'Posting…' : ranOnce ? '↻ Run again' : '▶ Post both versions'}
            </button>
            {running && (
              <span className="timer">
                <span className="think">
                  <span className="spinner"></span>Collecting applications…
                </span>
              </span>
            )}
          </div>

          {ranOnce && !running && (
            <>
              <div className="payoff" style={{ paddingTop: 20 }}>
                <div className="vs-row">
                  <div className="vs-cell">
                    <div className="l">Risky version</div>
                    <div className="t">8 applies</div>
                  </div>
                  <div className="vs-cell">
                    <div className="l">Your version</div>
                    <div className="t">31 applies</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <b>What changed:</b> the real salary band alone accounts for most of the lift, candidates
                stopped self-excluding over vague pay. The neutral language and specific requirements brought
                in a noticeably wider range of applicants too.
              </div>

              <div className="keep-card">
                <h3>✦ Your takeaway: everything from this lesson</h3>
                <p>
                  Copy the reusable prompt and use it today in Claude, Copilot, Gemini, whatever your team
                  has, on any brief.
                </p>
                <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 8 }}>
                  The full brief-to-advert prompt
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
                    <b>Describe the work, never the person.</b> Anything that describes a personality rather
                    than a job requirement is a compliance risk and a conversion problem, at the same time.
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
