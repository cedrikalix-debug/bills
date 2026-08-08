import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchMyProgress, upsertLessonProgress } from '../lib/data.js'
import './Lesson.css'

const LESSON_ID = 'cv-screening'
const TOTAL = 7

const SAFE_PROMPT = `Score the CV below ONLY against these requirements: [paste your 5 must-haves here].

Rules:
1. Judge only against those requirements, nothing else.
2. Ignore name, age, gender and nationality.
3. For each requirement, quote the exact evidence from the CV, or mark it "missing".
4. Do not state anything the CV does not actually say.

Then give a score out of 5 and a one-line verdict.`

const RULE_FRAGS = {
  1: 'Score it ONLY against the 5 listed requirements. ',
  2: 'Ignore name, age, gender and nationality. ',
  3: 'For each, quote the evidence or mark it missing. ',
}

const RESULT_LINES = [
  { hit: true, bad: false, label: '3+ yrs agency recruitment', quote: '"4 years\' agency experience".' },
  { hit: true, bad: false, label: 'Billed £150k+', quote: '"£180k in 2024".' },
  { hit: true, bad: true, label: 'Full 360 desk + team lead', quote: '"manages a team of 3 junior consultants".' },
  { hit: true, bad: false, label: 'Tech/IT experience', quote: '"IT and technology contract markets".' },
  { hit: false, bad: false, label: 'UK-based', quote: '"Manchester, UK"; confirm right-to-work on the call.' },
]

function copyText(text, setCopied) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })
    .catch(() => {})
}

export default function Lesson() {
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
  const [deepOpen, setDeepOpen] = useState(false)

  const [running, setRunning] = useState(false)

  const [caught, setCaught] = useState(false)
  const [flaggedIndex, setFlaggedIndex] = useState(null)
  const [mistakeHint, setMistakeHint] = useState('Tip: read each quote and ask "is that actually in the CV?"')

  const [takeCopied, setTakeCopied] = useState(false)
  const [takeSaved, setTakeSaved] = useState(false)

  const satisfied = {
    2: answered,
    4: addedCount === 3,
    6: caught,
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
    if (stage === TOTAL) finish()
    else next()
  }

  function predict(isRisky) {
    setChosen(isRisky ? 'B' : 'A')
  }

  function addRule(n) {
    if (rulesAdded[n]) return
    setRulesAdded((prev) => ({ ...prev, [n]: true }))
  }

  function runScreen() {
    setRunning(true)
    setTimeout(() => {
      setRunning(false)
      go(6)
    }, 2400)
  }

  function checkLine(index, isBad) {
    if (caught) return
    if (isBad) {
      setCaught(true)
      setMistakeHint('')
    } else {
      setFlaggedIndex(index)
      setTimeout(() => setFlaggedIndex(null), 700)
      setMistakeHint('Not that one, that quote is really in the CV. Look for a claim the CV never makes.')
    }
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
            <span className="dot"></span>Claude for Recruiters · Lesson 2
          </div>
          <h1>Screen a stack of CVs in the time it takes to read one.</h1>
          <p className="big muted">
            The average recruiter loses <b style={{ color: 'var(--ink)' }}>17.7 hours of admin per vacancy</b>.
            A big chunk is reading CVs one by one against a spec. By the end you'll do it in seconds, safely,
            and you'll understand it well enough to use in any AI tool your team already has.
          </p>
          <div className="card card-lime">
            <b>Fair warning:</b> most recruiters who try this get it subtly wrong and build bias into their
            screening without noticing. This lesson is about doing it the safe way, and knowing <em>why</em>{' '}
            it's safe.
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
              Safe CV-screening prompt, ready to use
            </div>
            <div className="takebox">{SAFE_PROMPT}</div>
            <button className="btn btn-lime" onClick={() => copyText(SAFE_PROMPT, setRushCopied)}>
              {rushCopied ? '✓ Copied' : 'Copy prompt'}
            </button>
            <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setRushSaved(true)}>
              ＋ Save to library
            </button>
            <div className={`saved-toast ${rushSaved ? 'show' : ''}`}>✓ Saved to Library → Screening.</div>
            <p style={{ fontSize: '.88rem', color: 'var(--muted)', marginTop: 14 }}>
              Got what you need? You can go now. But the 5-minute lesson teaches you <em>why</em> it works, so
              you can adapt it to anything, and spot when the AI gets it wrong. Worth it.
            </p>
          </div>
        </section>

        {/* 2 PREDICT */}
        <section className={`stage ${stage === 2 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>First, a gut check
          </div>
          <h2>A colleague uses this prompt every day. Safe or risky?</h2>
          <p className="muted big">No teaching yet. Just go with your instinct.</p>
          <div className="demo-prompt">
            "Here's a CV and the job spec. Tell me if this is a good candidate and give them a score out of
            10."
          </div>
          <div className="choices">
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'A' ? 'wrong' : ''}`}
              onClick={() => predict(false)}
            >
              <span className="key">A</span>Totally fine, it's quick and it works
            </button>
            <button
              className={`choice ${answered ? 'locked' : ''} ${chosen === 'B' || bChoiceRevealed ? 'correct' : ''}`}
              onClick={() => predict(true)}
            >
              <span className="key">B</span>Risky, something about this could cause a problem
            </button>
          </div>
          <div className={`verdict-note oops ${answered ? 'show' : ''}`}>
            <p>
              <b>Here's the catch:</b> that prompt is a genuine legal risk, and most people pick "fine". The
              word "good" is the problem. You never told the AI what <em>good</em> means, so it decides for
              itself, using patterns from its training data that can quietly lean on someone's name, age, or
              background. It feels quick and harmless. That's exactly why it's dangerous. Let's fix it.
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
          <h2>AI is a mirror, not a judge</h2>
          <p className="big">
            This is the one idea the whole lesson rests on. It reflects back whatever standard you give it.
          </p>
          <div className="card">
            Ask <em>"is this candidate good?"</em> and you've given it no standard, so it invents one, and you
            don't control what it invents. Ask <em>"does this CV show evidence of these 5 specific things?"</em>{' '}
            and you've handed it your standard. Now it's not judging the person. It's matching text to a
            checklist, which is something AI is genuinely reliable at.
          </div>
          <p className="big muted">
            So the fix isn't a magic prompt. It's giving the AI a clear standard and refusing to let it guess.
            Next, you'll build that prompt yourself.
          </p>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => go(4)}>
              Build the safe version →
            </button>
          </div>
        </section>

        {/* 4 BUILD THE PROMPT */}
        <section className={`stage ${stage === 4 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Build it yourself
          </div>
          <h2>Turn the risky prompt into a safe one</h2>
          <p className="muted big">
            Start with the weak prompt. Add each rule and watch it get safer. Notice what each one does.
          </p>
          <div className="builder">
            <span className="base">"Score this CV against the job spec. </span>
            {rulesAdded[1] && <span className="frag">{RULE_FRAGS[1]}</span>}
            {rulesAdded[2] && <span className="frag">{RULE_FRAGS[2]}</span>}
            {rulesAdded[3] && <span className="frag">{RULE_FRAGS[3]}</span>}
            <span className="base">"</span>
          </div>
          <div className="rules">
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[1] ? 'added' : ''}`} onClick={() => addRule(1)}>
                <span>Only score against the 5 listed requirements, nothing else</span>
                <span className="add">{rulesAdded[1] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[1] ? 'show' : ''}`}>
                <div className="why-h">Why this works on the AI</div>
                <p>
                  An AI predicts the most likely response to your words. "Is this a good candidate?" has
                  thousands of plausible answers, so it picks from a wide, unpredictable spread, including
                  biased ones. Naming 5 fixed requirements shrinks that spread to a narrow band: "does the text
                  show these 5 things, yes or no?" <b>Specific input narrows what the AI can say. That's not
                  politeness, it's control.</b>
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[2] ? 'added' : ''}`} onClick={() => addRule(2)}>
                <span>Ignore name, age, gender and nationality</span>
                <span className="add">{rulesAdded[2] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[2] ? 'show' : ''}`}>
                <div className="why-h">Why this works on the AI</div>
                <p>
                  AI has no boundaries unless you set them. It won't assume "obviously don't be biased", the
                  way a person would. A <em>stated</em> negative instruction is something the model can
                  actively hold and check itself against; an unstated one simply doesn't exist to it.{' '}
                  <b>You have to say the quiet part out loud, because the AI infers nothing.</b>
                </p>
              </div>
            </div>
            <div className="rule-wrap">
              <button className={`rule ${rulesAdded[3] ? 'added' : ''}`} onClick={() => addRule(3)}>
                <span>For each requirement, quote the evidence or mark it missing</span>
                <span className="add">{rulesAdded[3] ? '✓ added' : '＋ add'}</span>
              </button>
              <div className={`why ${rulesAdded[3] ? 'show' : ''}`}>
                <div className="why-h">Why this works on the AI</div>
                <p>
                  This is the clever one. Ask for a verdict and the AI writes the answer first, then justifies
                  it backwards, which is exactly when it invents things. Force it to <em>quote the evidence
                  first</em> and you flip the order of its thinking: it must find the real text before it
                  judges. <b>You're not just asking for proof, you're changing the sequence the AI reasons
                  in.</b> Same reason "show your working" makes it more accurate.
                </p>
              </div>
            </div>
          </div>
          <div className={`verdict-note oops ${addedCount === 3 ? 'show' : ''}`}>
            <p>
              <b>That's it, you just built a safe screening prompt, and you know why each piece works.</b> Now
              the pattern underneath all three: <b>structure, order, and specificity are how you control an
              AI.</b>
            </p>
            <div className="deep-toggle" onClick={() => setDeepOpen((v) => !v)}>
              ＋ One more level: why the layout itself matters
            </div>
            <div className={`deep ${deepOpen ? 'show' : ''}`}>
              <p>
                <b>Why a numbered list beats a paragraph:</b> the AI reads your prompt as instructions
                competing for attention. Bury them in one flowing sentence and they blur, so some get followed
                and some get dropped. Separate them into numbered rules and each becomes its own unmissable
                checklist item.
              </p>
              <p style={{ marginTop: 12 }}>
                <b>Why order matters:</b> AI weights the start and end of a prompt more heavily than the
                middle. That's why the most important rule, "only score against these requirements", goes
                first, where it anchors everything after it. Hide your key constraint in the middle and it
                carries less weight. <b>Order is priority.</b>
              </p>
            </div>
          </div>
          <div className="actions">
            <button className="btn btn-primary" disabled={addedCount !== 3} onClick={() => go(5)}>
              Run it on a real CV →
            </button>
          </div>
        </section>

        {/* 5 RUN IT */}
        <section className={`stage ${stage === 5 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Your turn · real work
          </div>
          <h2>Run your prompt on this candidate</h2>
          <p className="muted big">
            In your own account this is where you'd paste a CV you're screening today. Hit run.
          </p>
          <div className="spec-box">
            <b>ROLE:</b> Senior Recruitment Consultant, Tech desk
            <br />
            <b>MUST-HAVES:</b> 3+ yrs agency recruitment · billed £150k+ in a year · tech/IT experience · full
            360 desk · UK-based
          </div>
          <div className="cv-panel">
            <div className="cv-head">
              <span>candidate_cv.pdf</span>
              <span>loaded ✓</span>
            </div>
            <div className="cv-body">{`JORDAN AVERY   ·   Manchester, UK

SUMMARY
Recruitment consultant with 4 years' agency experience across IT and technology contract markets. Consistent top-third biller, £180k in the last 12 months. Runs a full 360 desk from BD to placement.

EXPERIENCE
Senior Consultant, Bright Talent (2022 to present)
· Full 360 tech contract desk (DevOps, cloud)
· Billed £180k in 2024, up from £140k in 2023

Consultant, HireLine Agency (2020 to 2022)
· Perm IT recruitment, mid-market clients

SKILLS
Boolean sourcing · LinkedIn Recruiter · Bullhorn ATS · client BD`}</div>
          </div>
          <div className="run-row">
            <button className="btn btn-lime" disabled={running} style={{ opacity: running ? 0.6 : 1 }} onClick={runScreen}>
              {running ? 'Screening…' : '▶ Run the screen'}
            </button>
            {running && (
              <span className="timer">
                <span className="think">
                  <span className="spinner"></span>Matching CV to your 5 requirements…
                </span>
              </span>
            )}
          </div>
          <div className="note-sim">
            Prototype: shows a simulated result so you feel the flow. In the live product this button calls
            your n8n workflow, which runs Claude on the real CV.
          </div>
        </section>

        {/* 6 SPOT THE MISTAKE */}
        <section className={`stage ${stage === 6 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Don't trust it blindly
          </div>
          <h2>One of these is wrong. Find it.</h2>
          <p className="muted big">
            AI sounds confident even when it invents things. This is the habit that protects you: check every
            claim against the CV. Tap the line that isn't actually supported.
          </p>
          <div className="result-block">
            <div className="rh">AI screen · scored on your 5 requirements</div>
            {RESULT_LINES.map((line, i) => (
              <button
                key={line.label}
                className={`rline ${flaggedIndex === i ? 'flagged' : ''} ${caught && line.bad ? 'caught' : ''}`}
                onClick={() => checkLine(i, line.bad)}
              >
                <span className={`m ${line.hit ? 'hit' : 'q'}`}>{line.hit ? '✓' : '?'}</span>
                <span>
                  <b>{line.label}</b>: {line.quote}
                </span>
                <span className="tag-bad">{line.bad ? 'made up ✕' : '✓ supported'}</span>
              </button>
            ))}
          </div>
          <div className={`verdict-note oops ${caught ? 'show' : ''}`}>
            <p>
              <b>Caught it.</b> The CV never mentions managing anyone. The AI invented "a team of 3 junior
              consultants". This is called a hallucination, and it's why rule 3 matters: because you demanded
              a quote, the made-up claim is easy to catch. It couldn't quote what wasn't there, so it
              fabricated a quote, and now you can spot it. <b>Never ship an AI screen you haven't
              eyeballed.</b>
            </p>
          </div>
          {!caught && <p className="hintline">{mistakeHint}</p>}
          <div className="actions">
            <button className="btn btn-primary" disabled={!caught} onClick={() => go(7)}>
              Finish →
            </button>
          </div>
        </section>

        {/* 7 PAYOFF */}
        <section className={`stage ${stage === 7 ? 'on' : ''}`}>
          <div className="lesson-tag">
            <span className="dot"></span>Done
          </div>
          <div className="verdict">
            <div className="score">4/5</div>
            <div>
              <b>Strong match, shortlist</b>, once you strip the invented line and confirm right-to-work.
            </div>
          </div>
          <div className="payoff">
            <p className="muted big" style={{ marginBottom: 0 }}>
              Even with a careful human check, you screened that in
            </p>
            <div className="vs-row">
              <div className="vs-cell">
                <div className="l">By hand</div>
                <div className="t">~18 min</div>
              </div>
              <div className="vs-cell">
                <div className="l">Just now</div>
                <div className="t">~2 min</div>
              </div>
            </div>
            <p className="muted">
              Across 40 CVs that's most of a day back, and every score is tied to the spec with evidence
              you've verified, so it holds up if anyone asks how you shortlisted.
            </p>
          </div>
          <div className="keep-card">
            <h3>✦ Your takeaway: everything from this lesson</h3>
            <p>
              Forgotten a bit? It's all here. Copy the full prompt and use it today in Claude, Copilot,
              Gemini, whatever your team has.
            </p>
            <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 8 }}>
              The full safe-screening prompt
            </div>
            <div className="takebox">{SAFE_PROMPT}</div>
            <button className="btn btn-lime" onClick={() => copyText(SAFE_PROMPT, setTakeCopied)}>
              {takeCopied ? '✓ Copied' : 'Copy the full prompt'}
            </button>
            <button className="btn btn-lime" style={{ marginLeft: 8 }} onClick={() => setTakeSaved(true)}>
              ＋ Save to my library
            </button>
            <div className={`saved-toast ${takeSaved ? 'show' : ''}`}>✓ Saved to Library → Screening.</div>

            <div style={{ borderTop: '1px solid #2a2a26', marginTop: 20, paddingTop: 18 }}>
              <div style={{ fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.06em', color: '#8a887f', fontWeight: 600, marginBottom: 10 }}>
                The one thing to remember
              </div>
              <p style={{ color: '#e8e6de', fontSize: '.95rem', margin: 0 }}>
                <b>AI is a mirror, not a judge.</b> Give it a specific, evidence-backed standard and it's fast
                and fair. Leave it vague and it guesses, and quietly picks up bias. Always check its quotes
                against the source before you trust it.
              </p>
            </div>
          </div>
          <div className="card">
            <b>What you actually learned:</b> AI is a mirror. Give it a specific, evidence-backed standard and
            it's fast and fair; leave it vague and it guesses. Plus the habit that keeps you safe: always
            check its quotes. You'll use both in the next lesson on writing job adverts.
          </div>
          <div className="actions">
            <button className="btn btn-primary" onClick={finish}>
              Complete lesson →
            </button>
            <button className="btn btn-ghost" onClick={() => go(1)}>
              Replay
            </button>
          </div>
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
            {stage === TOTAL ? 'Finish' : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  )
}
