import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchMyAssignments } from '../lib/data.js'
import { BUILT_LESSON_IDS } from './LessonRouter.jsx'
import './Learning.css'

const CATEGORY_DOT = {
  Sourcing: 'dot-source',
  Screening: 'dot-screen',
  Scheduling: 'dot-schedule',
  Outreach: 'dot-outreach',
  Admin: 'dot-admin',
  Writing: 'dot-write',
  Foundations: 'dot-found',
}

const NEW_THIS_WEEK = [
  {
    category: 'Sourcing',
    dot: 'dot-source',
    title: "Find who's hiring before your competitors",
    body: 'Use AI to scan job boards and build a target list each morning in minutes, not hours.',
    meta: '~12 min · saves 5 hrs/wk',
  },
  {
    category: 'Sourcing',
    dot: 'dot-source',
    title: 'Boolean strings without the headache',
    body: 'Turn a plain-English brief into a precise Boolean search in seconds. Keeps the reusable prompt.',
    meta: '~10 min · saves 15 min/search',
  },
  {
    category: 'Scheduling',
    dot: 'dot-schedule',
    title: "Kill the interview scheduling back-and-forth",
    body: 'Draft scheduling messages that cut the endless email chain. 67% of recruiters lose up to 2 hrs per interview to this.',
    meta: '~9 min · saves 7 hrs/wk',
  },
]

const FULL_LIBRARY = [
  {
    category: 'Foundations',
    dot: 'dot-found',
    title: 'How AI actually thinks (and why it matters)',
    body: "The one idea that makes every prompt better: give it a standard, don't let it guess.",
    meta: 'Coming soon',
    locked: true,
  },
  {
    category: 'Foundations',
    dot: 'dot-found',
    title: 'Which AI tool for which job',
    body: 'Claude, ChatGPT, Gemini, Copilot. What each is best at for recruitment work.',
    meta: 'Coming soon',
    locked: true,
  },
  {
    category: 'Sourcing',
    dot: 'dot-source',
    title: 'Build a target list every morning',
    body: 'Find companies actively hiring, fast, using AI to scan and shortlist.',
    meta: '~12 min',
    locked: true,
  },
  {
    category: 'Admin',
    dot: 'dot-admin',
    title: 'Turn call notes into clean ATS records',
    body: 'Stop retyping. Summarise calls into structured notes in one pass.',
    meta: '~8 min',
    locked: true,
  },
  {
    category: 'Writing',
    dot: 'dot-write',
    title: 'Interview notes to client submission',
    body: 'Rough notes become a polished, client-ready write-up in seconds.',
    meta: '~10 min',
    locked: true,
  },
]

const CHIPS = ['All', 'Sourcing', 'Screening', 'Scheduling', 'Outreach', 'Admin', 'Writing', 'Foundations']

function LessonCard({ item }) {
  return (
    <div className={`lcard ${item.locked ? 'locked' : ''}`}>
      <div className="lc-top">
        <span className="cat">
          <span className={`dot ${item.dot}`}></span>
          {item.category}
        </span>
        {item.done && <span className="status done">✓ Done</span>}
        {item.link && <span className="status go">{item.statusLabel}</span>}
        {item.locked && <span className="status soon">🔒 Soon</span>}
        {item.status === 'new' && <span className="status new">New</span>}
      </div>
      <h4>{item.title}</h4>
      <p>{item.body}</p>
      <div className="lc-foot">
        <span className="meta">{item.meta}</span>
        {item.link && (
          <Link to={item.link} className="status go" style={{ textDecoration: 'none' }}>
            Open →
          </Link>
        )}
      </div>
    </div>
  )
}

const TUTOR_ANSWERS = {
  bias: 'Good question. "Bias-checked" means the screening method is built so the AI judges a candidate ONLY on the job\'s real requirements, never on their name, age, gender or background. You do it by telling the AI exactly what to score against, and telling it to ignore personal details. That keeps shortlisting fair and legally defensible.',
  specific:
    'Because AI fills any gap you leave. Ask "is this candidate good?" and it invents its own standard, which can be biased. Give it 5 specific requirements and it can only judge on those. Vague = it guesses. Specific = you\'re in control.',
  made: 'Force it to quote evidence. If you tell the AI "quote the exact line from the CV or mark it missing", it can\'t invent a qualification, because it can\'t quote something that isn\'t there. Any made-up claim then stands out, so you catch it before trusting the result.',
  default:
    'Great question. In the full version I\'ll break this down step by step using Claude, tailored to your exact lesson. For now, try one of the quick questions above, or revisit the lesson\'s "why it works" section, that usually clears it up.',
}

function tutorReply(text) {
  const t = text.toLowerCase()
  if (t.includes('bias')) return TUTOR_ANSWERS.bias
  if (t.includes('specific') || t.includes('vague')) return TUTOR_ANSWERS.specific
  if (t.includes('made') || t.includes('spot') || t.includes('hallucinat') || t.includes('up')) return TUTOR_ANSWERS.made
  return TUTOR_ANSWERS.default
}

const QUICK_QUESTIONS = [
  'What does "bias-checked" screening actually mean?',
  'Why is a specific prompt better than a vague one?',
  'How do I spot when AI makes something up?',
]

function Tutor() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { from: 'bot', text: "Hi 👋 I'm your tutor. If any lesson didn't click, ask me to break it down in plain English. What are you working on?" },
  ])
  const [showQuick, setShowQuick] = useState(true)
  const [input, setInput] = useState('')

  function send(text) {
    if (!text.trim()) return
    setMessages((m) => [...m, { from: 'user', text }])
    setShowQuick(false)
    setTimeout(() => {
      setMessages((m) => [...m, { from: 'bot', text: tutorReply(text) }])
    }, 400)
  }

  return (
    <>
      {!open && (
        <button className="tutor-fab" onClick={() => setOpen(true)}>
          <span className="pulse"></span>Ask your AI tutor
        </button>
      )}
      {open && (
        <div className="tutor-panel">
          <div className="tutor-head">
            <div className="th-l">
              <div className="th-ic">✦</div>
              <div>
                <h4>Your AI Tutor</h4>
                <div className="th-sub">Stuck on anything? Ask.</div>
              </div>
            </div>
            <button className="tutor-close" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <div className="tutor-body">
            {messages.map((m, i) => (
              <div className={`msg ${m.from}`} key={i}>
                {m.text}
              </div>
            ))}
          </div>
          {showQuick && (
            <div className="quick-qs">
              {QUICK_QUESTIONS.map((q) => (
                <button className="quick-q" key={q} onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}
          <div className="tutor-input">
            <input
              type="text"
              placeholder="Ask anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  send(input)
                  setInput('')
                }
              }}
            />
            <button
              onClick={() => {
                send(input)
                setInput('')
              }}
            >
              Send
            </button>
          </div>
          <div className="tutor-note">Demo: sample answers shown. The live tutor connects to Claude.</div>
        </div>
      )}
    </>
  )
}

export default function Learning() {
  const { user, profile } = useAuth()
  const [chip, setChip] = useState('All')
  const [myAssignments, setMyAssignments] = useState([])

  useEffect(() => {
    if (!user) return
    fetchMyAssignments(user.id).then(setMyAssignments).catch((e) => console.error(e))
  }, [user])

  const filteredLibrary = chip === 'All' ? FULL_LIBRARY : FULL_LIBRARY.filter((i) => i.category === chip)
  const firstName = profile?.full_name || (user?.email ? user.email.split('@')[0] : 'there')

  const completedCount = myAssignments.filter((a) => a.progress?.status === 'done').length
  const inProgressCount = myAssignments.filter((a) => a.progress?.status === 'in_progress').length
  const continueItem = myAssignments.find((a) => a.progress?.status === 'in_progress')

  const myPath = myAssignments.map((a) => ({
    category: a.category,
    dot: CATEGORY_DOT[a.category] || 'dot-found',
    title: a.title,
    body: a.description,
    meta: a.progress?.status === 'done' ? 'Completed' : a.progress?.status === 'in_progress' ? 'In progress' : a.time_saved_label,
    link: BUILT_LESSON_IDS.includes(a.id) ? `/lesson/${a.id}` : undefined,
    statusLabel: a.progress?.status === 'done' ? 'Done' : a.progress?.status === 'in_progress' ? 'Resume' : 'Start',
    done: a.progress?.status === 'done',
  }))

  return (
    <div className="learning">
      <div className="topbar">
        <div className="topbar-in">
          <div className="brand">
            <span className="mk"></span>Billable
          </div>
          <nav className="top-nav">
            <a href="#" className="active">
              My Learning
            </a>
            <a
              href="#libSec"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('libSec')?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              Library
            </a>
            <Link to="/dashboard">Manager view</Link>
          </nav>
          <div className="top-right">
            <span className="streak">🔥 4-day streak</span>
            <div className="avatar">{user?.email ? user.email.slice(0, 2).toUpperCase() : '?'}</div>
          </div>
        </div>
      </div>

      <div className="main">
        <div className="welcome">
          <div>
            <h1>Welcome back, {firstName}</h1>
            <p>You're building real AI skills for your desk. Keep the streak going.</p>
          </div>
          <div className="progress-pill">
            <div>
              <div className="pv">{completedCount}</div>
              <div className="pl">Completed</div>
            </div>
            <div>
              <div className="pv">{inProgressCount}</div>
              <div className="pl">In progress</div>
            </div>
            <div>
              <div className="pv">{myAssignments.length}</div>
              <div className="pl">Assigned</div>
            </div>
          </div>
        </div>

        {continueItem && (
          <div className="continue">
            <div>
              <div className="c-tag">Continue where you left off</div>
              <h3>{continueItem.title}</h3>
              <p>{continueItem.description}</p>
              <div className="cbar">
                <i style={{ width: `${Math.round(((continueItem.progress?.current_step ?? 1) / 7) * 100)}%` }}></i>
              </div>
              <div className="cprog">Step {continueItem.progress?.current_step ?? 1} of 7</div>
            </div>
            <Link to={BUILT_LESSON_IDS.includes(continueItem.id) ? `/lesson/${continueItem.id}` : '#'} className="btn-lime">
              Resume lesson →
            </Link>
          </div>
        )}

        <div className="sec-head">
          <h2>
            New this week <span className="tagn">Just added</span>
          </h2>
          <span className="see-all">We add new lessons every week</span>
        </div>
        <div className="lgrid">
          {NEW_THIS_WEEK.map((item) => (
            <LessonCard item={{ ...item, status: 'new' }} key={item.title} />
          ))}
        </div>

        <div className="sec-head">
          <h2>Your learning path</h2>
          <span className="see-all">Assigned to you</span>
        </div>
        {myPath.length === 0 ? (
          <p style={{ color: 'var(--muted)', marginBottom: 16 }}>
            Nothing assigned yet — your manager can assign training from the dashboard.
          </p>
        ) : (
          <div className="lgrid">
            {myPath.map((item) => (
              <LessonCard item={item} key={item.title} />
            ))}
          </div>
        )}

        <div className="sec-head" id="libSec">
          <h2>Full library</h2>
          <span className="see-all">Browse every lesson</span>
        </div>
        <div className="chips">
          {CHIPS.map((c) => (
            <button key={c} className={`chip ${chip === c ? 'on' : ''}`} onClick={() => setChip(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="lgrid">
          {filteredLibrary.map((item) => (
            <LessonCard item={item} key={item.title} />
          ))}
        </div>
      </div>

      <Tutor />
    </div>
  )
}
