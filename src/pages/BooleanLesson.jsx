import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchMyProgress, upsertLessonProgress } from '../lib/data.js'
import './Lesson.css'

const LESSON_ID = 'boolean-search'
const TOTAL = 5

const REUSABLE_PROMPT = `Turn this brief into a precise Boolean search string: [paste the client brief here].

Rules:
1. Group every synonym, abbreviation or alternate spelling for a requirement with OR, wrapped in brackets.
2. Join each distinct requirement group with AND.
3. Use NOT to exclude obvious noise (e.g. junior-level terms for a senior role).
4. Wrap exact multi-word phrases in quotes, e.g. "React.js".

Return only the final Boolean string, ready to paste into LinkedIn or your ATS.`

const RULE_FRAGS = {
  1: '(Senior OR "Sr." OR Lead) ',
  2: 'AND (React OR "React.js" OR ReactJS) ',
  3: 'AND (London OR "Greater London") NOT (Junior OR Graduate OR Intern) ',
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

export default function BooleanLesson() {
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

  const [chosen, setChosen] = useState(null) // 'A' | 'B'
  const answered = chosen !== null

  const [rulesAdded, setRulesAdded] = useState({ 1: false, 2: false, 3: false })
  const addedCount = Object.values(rulesAdded).filter(Boolean).length

  const [running, setRunning] = useState(false)
  const [ranOnce, setRanOnce] = useState(false)

  const [takeCopied, setTakeCopied] = useState(false)
  const [takeSaved, setTakeSaved] = useState(false)

  const satisfied = {
    2: answered,
    4: addedCount === 3,
    5: ranOnce,
  }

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

  function runSearch() {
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
  const builtString = `(Senior OR "Sr." OR Lead) ${rulesAdded[2] ? 'AND (React OR "React.js" OR ReactJS) ' : ''}${rulesAdded[3] ? 'AND (London OR "Greater London") NOT (Junior OR Graduate OR Intern)' : ''}`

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
            <span className="dot"></span>Claude for Recruiters · Lesson 3
          </div>
          <h1>Turn a messy brief into a Boolean string that actually finds people.</h1>
          <p className="big muted">
            Most recruiters search job boards with plain keywords, like typing a sentence into a search bar.
            That silently excludes anyone who phrased their title differently. By the end you'll build search
            strings that catch every real match, not just the obvious ones.
          </p>
          <div className="card card-lime">
            <b>Fair warning:</b> a "good enough" Boolean string still misses most of the market. This lesson
            is about the structure that actually catches everyone, and <em>why</em> it works.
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
              Brief-to-Boolean prompt, ready to use
            </div>
            <div className="takebox">{REUSABLE_PROMPT}</div>
            <button className="btn btn-lime" onClick={() => copyText(REUSABLE_PROMPT, setRushCopied)}>
              {rushCopied ? '✓ Copied' : 'Copy prompt'}
            </button>
            <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setRushSaved(true)}>
              ＋ Save to library
            </button>
            <div className={`saved-toast ${rushSaved ? 'show' : ''}`}>✓ Saved to Library → Sourcing.</div>
            <p style={{ fontSize: '.88rem', color: 'var(--muted)', marginTop: 14 }}>
              Got what you need? You can go now. But the lesson teaches you <em>why</em> the structure works,
              so you can build it by hand when you need to. Worth it.
            </p>
          </div>
        </section>

        {/* 2 PREDICT */}
        <section className={`stage ${stage === 2 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>First, a gut check
          </div>
          <h2>A colleague always searches like this. Good or risky?</h2>
          <p className="muted big">No teaching yet. Just go with your instinct.</p>
          <div className="demo-prompt">"senior react developer london"</div>
          <div className="choices">
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'A' ? 'wrong' : ''}`}
              onClick={() => predict(false)}
            >
              <span className="key">A</span>Fine, it finds the relevant people
            </button>
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'B' || bChoiceRevealed ? 'correct' : ''}`}
              onClick={() => predict(true)}
            >
              <span className="key">B</span>Risky, it'll miss loads of strong matches
            </button>
          </div>
          <div className={`verdict-note oops ${answered ? 'show' : ''}`}>
            <p>
              <b>Here's the catch:</b> a plain string like that is really just an AND of exact words. It
              won't match "Sr. React Engineer", "React.js Developer" or "Greater London". Every synonym,
              abbreviation and alternate spelling that isn't in your string is invisible to the search. It
              feels thorough. It's actually the narrowest possible search. Let's fix it.
            </p>
          </div>
          <div className="actions">
            <button className="btn btn-primary" disabled={!answered} onClick={() => go(3)}>
              I see it →
            </button>
          </div>
        </section>

        {/* 3 THE WHY */}
        <section className={`stage ${stage === 3 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>The core idea
          </div>
          <h2>Boolean is just AND, OR and NOT</h2>
          <p className="big">
            This is the one idea the whole lesson rests on. A search engine has no idea two words mean the
            same thing unless you tell it.
          </p>
          <div className="card">
            <b>OR</b> gathers every synonym for one requirement into a group, so any of them counts. <b>AND</b>{' '}
            joins separate requirement groups, so a candidate needs all of them. <b>NOT</b> strips out obvious
            noise, like junior-level titles for a senior role. Three operators, and almost every bad Boolean
            string is just missing one of them.
          </div>
          <p className="big muted">
            So the fix isn't a cleverer keyword. It's grouping synonyms before you search. Next, you'll build
            that string yourself.
          </p>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => go(4)}>
              Build the string →
            </button>
          </div>
        </section>

        {/* 4 BUILD IT */}
        <section className={`stage ${stage === 4 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Build it yourself
          </div>
          <h2>Turn the naive search into a real Boolean string</h2>
          <p className="muted big">
            Brief: <em>"Looking for a senior React developer in London, not junior-level."</em> Add each
            piece and watch the string widen.
          </p>
          <div className="builder">
            <span className="base">"</span>
            <span className="frag">{RULE_FRAGS[1]}</span>
            {rulesAdded[2] && <span className="frag">{RULE_FRAGS[2]}</span>}
            {rulesAdded[3] && <span className="frag">{RULE_FRAGS[3]}</span>}
            <span className="base">"</span>
          </div>
          <div className="rules">
            <div className="rule-wrap">
              <div className="rule added" style={{ cursor: 'default' }}>
                <span>Group every synonym for a requirement with OR, wrapped in brackets</span>
                <span className="add">✓ added</span>
              </div>
              <div className="why show">
                <div className="why-h">Why this works on the search</div>
                <p>
                  "Senior" alone matches nothing titled "Sr." or "Lead". Wrapping the synonyms in{' '}
                  <code>(Senior OR "Sr." OR Lead)</code> tells the engine any of these count as the same
                  requirement. <b>This is already added above, since every string starts here.</b>
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[2] ? 'added' : ''}`} onClick={() => addRule(2)}>
                <span>Join the next requirement with AND, grouped the same way</span>
                <span className="add">{rulesAdded[2] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[2] ? 'show' : ''}`}>
                <div className="why-h">Why this works on the search</div>
                <p>
                  Without <b>AND</b>, the engine treats every word as optional and returns anyone who matches
                  any part, drowning you in noise. <b>AND</b> between groups means a candidate must have both
                  the seniority AND the skill, each still allowing its own synonyms.
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[3] ? 'added' : ''}`} onClick={() => addRule(3)}>
                <span>Add the location group, then NOT to exclude junior noise</span>
                <span className="add">{rulesAdded[3] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[3] ? 'show' : ''}`}>
                <div className="why-h">Why this works on the search</div>
                <p>
                  <b>NOT</b> actively removes profiles containing those words, even if they'd otherwise match.
                  Without it, "Junior React Developer, aspiring to senior" can slip through on keyword
                  overlap. <b>NOT is a filter, not just an absence.</b>
                </p>
              </div>
            </div>
          </div>
          <div className={`verdict-note oops ${addedCount === 3 ? 'show' : ''}`}>
            <p>
              <b>That's a real Boolean string, and you know why every piece is there.</b> Same three
              operators, every time: group synonyms with OR, join requirements with AND, exclude noise with
              NOT.
            </p>
          </div>
          <div className="actions">
            <button className="btn btn-primary" disabled={addedCount !== 3} onClick={() => go(5)}>
              Run the search →
            </button>
          </div>
        </section>

        {/* 5 RUN IT + PAYOFF */}
        <section className={`stage ${stage === 5 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Your turn · real work
          </div>
          <h2>Run both searches and compare</h2>
          <p className="muted big">
            In your own account this runs against LinkedIn or your ATS. Here, hit run to see what the naive
            search misses.
          </p>
          <div className="spec-box">
            <b>NAIVE SEARCH:</b> "senior react developer london"
            <br />
            <b>YOUR STRING:</b> {builtString}
          </div>
          <div className="run-row">
            <button className="btn btn-lime" disabled={running} style={{ opacity: running ? 0.6 : 1 }} onClick={runSearch}>
              {running ? 'Searching…' : ranOnce ? '↻ Run again' : '▶ Run both searches'}
            </button>
            {running && (
              <span className="timer">
                <span className="think">
                  <span className="spinner"></span>Matching profiles…
                </span>
              </span>
            )}
          </div>

          {ranOnce && !running && (
            <>
              <div className="payoff" style={{ paddingTop: 20 }}>
                <div className="vs-row">
                  <div className="vs-cell">
                    <div className="l">Naive search</div>
                    <div className="t">12</div>
                  </div>
                  <div className="vs-cell">
                    <div className="l">Your Boolean string</div>
                    <div className="t">47</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <b>Who the naive search missed:</b> Alex Chen — <em>"Lead Frontend Engineer (React.js),
                Greater London"</em>. No "senior", no "developer", no "London". Three synonym misses, one
                lost candidate, from a single naive search.
              </div>

              <div className="keep-card">
                <h3>✦ Your takeaway: everything from this lesson</h3>
                <p>
                  Copy the reusable prompt and use it today in Claude, Copilot, Gemini, whatever your team
                  has, on any brief.
                </p>
                <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 8 }}>
                  The full brief-to-Boolean prompt
                </div>
                <div className="takebox">{REUSABLE_PROMPT}</div>
                <button className="btn btn-lime" onClick={() => copyText(REUSABLE_PROMPT, setTakeCopied)}>
                  {takeCopied ? '✓ Copied' : 'Copy the full prompt'}
                </button>
                <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setTakeSaved(true)}>
                  ＋ Save to my library
                </button>
                <div className={`saved-toast ${takeSaved ? 'show' : ''}`}>✓ Saved to Library → Sourcing.</div>

                <div style={{ borderTop: '1px solid #2a2a26', marginTop: 20, paddingTop: 18 }}>
                  <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 10 }}>
                    The one thing to remember
                  </div>
                  <p style={{ color: '#e8e6de', fontSize: '.95rem', margin: 0 }}>
                    <b>Group synonyms with OR, join requirements with AND, exclude noise with NOT.</b> Every
                    weak Boolean string is missing one of the three.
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
