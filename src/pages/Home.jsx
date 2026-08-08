import { Link } from 'react-router-dom'
import './Home.css'

const MARQUEE_ITEMS = [
  'Screen CVs faster',
  'Boolean in seconds',
  'Outreach that lands',
  'Compliant adverts',
  'Client submissions',
  'Build your own skills',
]

export default function Home() {
  return (
    <div className="home">
      <nav>
        <div className="wrap nav-in">
          <div className="logo">
            <span className="mk"></span>Billable
          </div>
          <div className="nav-links">
            <a href="#how">How it works</a>
            <a href="#library">Library</a>
            <a href="#proof">Proof</a>
            <a href="#pricing">Pricing</a>
            <Link to="/login">Log in</Link>
            <a href="/demo/billable-platform.html" className="btn btn-out">
              See demo
            </a>
            <Link to="/signup" className="btn btn-fill">
              Get started
            </Link>
          </div>
        </div>
      </nav>

      <header>
        <div className="wrap hero-in">
          <div className="badge">
            <span className="d"></span>AI enablement for recruitment agencies
          </div>
          <h1>
            Turn AI into
            <br />
            <span className="hl">billable</span> <span className="out">hours.</span>
          </h1>
          <div className="hero-flex">
            <p className="lede">
              Your consultants already have the tools. Billable turns them into people
              who bill more with them, with training, ready-made workflows, and proof
              it worked.
            </p>
            <div className="hero-cta">
              <Link to="/signup" className="btn btn-fill">
                Get started
              </Link>
              <a href="/demo/billable-platform.html" className="btn btn-out">
                See demo
              </a>
            </div>
          </div>
        </div>
        <div className="marq">
          <div className="marq-track">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
              <span key={i}>{item}</span>
            ))}
          </div>
        </div>
      </header>

      <div className="blocks">
        <div className="block">
          <div className="n">7.5h</div>
          <div className="l">reclaimed per consultant, per week, on average.</div>
        </div>
        <div className="block">
          <div className="n">−72%</div>
          <div className="l">time to screen a stack of CVs against a spec.</div>
        </div>
        <div className="block">
          <div className="n">5 min</div>
          <div className="l">to stand up a live desk. Invite the team and go.</div>
        </div>
      </div>

      <section className="sec" id="problem">
        <div className="wrap">
          <div className="kick">The gap</div>
          <h2>Agencies adopted AI. Almost nobody adopted the skill.</h2>
          <p className="sub">
            Everyone's got a Claude or ChatGPT tab open. But access isn't capability,
            and it never shows up in billings. Most desks are scratching the surface.
          </p>
          <div className="cards2">
            <div className="card light">
              <h3>Where most desks are now</h3>
              <ul>
                <li>
                  <span className="b">01</span>One-line prompts, generic output,
                  quietly pasted into everything
                </li>
                <li>
                  <span className="b">02</span>No shared method, so everyone reinvents
                  it badly
                </li>
                <li>
                  <span className="b">03</span>Compliance nerves on screening, so
                  nobody commits
                </li>
                <li>
                  <span className="b">04</span>Owner has no idea if the shiny AI
                  subscription does anything
                </li>
              </ul>
            </div>
            <div className="card dark">
              <h3>Where Billable puts them</h3>
              <ul>
                <li>
                  <span className="b">01</span>Role-specific workflows for the exact
                  tasks a desk runs daily
                </li>
                <li>
                  <span className="b">02</span>A tested prompt library the whole team
                  pulls from
                </li>
                <li>
                  <span className="b">03</span>Vetted screening methods that reduce
                  bias, not add risk
                </li>
                <li>
                  <span className="b">04</span>A dashboard showing completion and
                  hours reclaimed per person
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="how">
        <div className="wrap">
          <div className="kick">How it works</div>
          <h2>Sign up the agency. We upskill the desk.</h2>
          <div className="flow">
            <div className="frow">
              <div className="fn">01</div>
              <h4>Invite the team</h4>
              <p>
                The owner or manager signs up and invites consultants. Everyone gets a
                seat and a role-based path.
              </p>
            </div>
            <div className="frow">
              <div className="fn">02</div>
              <h4>Learn on real work</h4>
              <p>
                Short modules where each one ends in a deliverable built for their
                live desk, never theory.
              </p>
            </div>
            <div className="frow">
              <div className="fn">03</div>
              <h4>Pull from the library</h4>
              <p>
                Ready-made prompts and workflows for screening, sourcing, outreach and
                submissions. Copy, tweak, ship.
              </p>
            </div>
            <div className="frow">
              <div className="fn">04</div>
              <h4>Prove the lift</h4>
              <p>
                The manager dashboard tracks who's trained and how many hours the desk
                is getting back.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="library">
        <div className="wrap">
          <div className="kick">The library</div>
          <h2>Not "AI for business." The tasks you run every day.</h2>
          <p className="sub">
            Every workflow is written for the desk, tested for safe output, and
            paired with training that teaches the why, so consultants can build their
            own.
          </p>
          <div className="lib">
            <div className="lrow">
              <div className="nm">Screen 40 CVs against a job spec</div>
              <div className="ty">Prompt + workflow</div>
              <span className="tag">bias-checked</span>
            </div>
            <div className="lrow">
              <div className="nm">Boolean string from a client brief</div>
              <div className="ty">Prompt pack</div>
              <span className="tag">saves ~15 min</span>
            </div>
            <div className="lrow">
              <div className="nm">Job brief → compliant advert</div>
              <div className="ty">Prompt + template</div>
              <span className="tag">tone-matched</span>
            </div>
            <div className="lrow">
              <div className="nm">Candidate outreach sequence · 5-touch</div>
              <div className="ty">Workflow</div>
              <span className="tag">personalised</span>
            </div>
            <div className="lrow">
              <div className="nm">Interview notes → client submission</div>
              <div className="ty">Prompt + workflow</div>
              <span className="tag">saves ~25 min</span>
            </div>
            <div className="lrow last">
              <div className="nm">Build a reusable skill for your desk</div>
              <div className="ty">Guided module</div>
              <span className="tag">advanced</span>
            </div>
          </div>
        </div>
      </section>

      <section className="sec proof" id="proof">
        <div className="wrap">
          <div className="kick">Manager dashboard</div>
          <h2>The part that renews the subscription: proof.</h2>
          <p className="sub">
            Completion bars are vanity. What keeps you subscribed is walking into a
            Monday meeting and showing exactly what the desk got back.
          </p>
          <div className="dash">
            <div className="metric hero-m">
              <div className="mk">Time reclaimed · this quarter</div>
              <div className="mv">
                146<small> hrs</small>
              </div>
              <div className="md">↑ across all desks</div>
            </div>
            <div className="metric">
              <div className="mk">Team trained</div>
              <div className="mv">
                11<small>/14</small>
              </div>
              <div className="md">3 in progress this week</div>
            </div>
            <div className="metric">
              <div className="mk">Avg CV screen time</div>
              <div className="mv">
                6<small> min</small>
              </div>
              <div className="md">down from 21 min</div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="pricing">
        <div className="wrap">
          <div className="kick">Pricing</div>
          <h2>Priced per seat. Paid back in billings.</h2>
          <p className="sub">
            Start with one desk, roll it across the floor. Minimum 5 seats so it's
            always worth the setup.
          </p>
          <div className="prices">
            <div className="plan light">
              <div className="pt">Desk</div>
              <div className="amt">
                £39<span> /seat/mo</span>
              </div>
              <div className="pd">For a single desk getting started. Min 5 seats.</div>
              <ul>
                <li>
                  <span className="c">→</span>Full workflow library
                </li>
                <li>
                  <span className="c">→</span>Role-based learning paths
                </li>
                <li>
                  <span className="c">→</span>Manager dashboard
                </li>
                <li>
                  <span className="c">→</span>Email support
                </li>
              </ul>
              <Link to="/signup" className="btn btn-out">
                Get Desk
              </Link>
            </div>
            <div className="plan pop">
              <div className="pt">
                Agency <span className="pop-tag">Most picked</span>
              </div>
              <div className="amt">
                £59<span> /seat/mo</span>
              </div>
              <div className="pd">For the whole floor. Where most agencies land.</div>
              <ul>
                <li>
                  <span className="c">→</span>Everything in Desk
                </li>
                <li>
                  <span className="c">→</span>Custom workflows for your niche
                </li>
                <li>
                  <span className="c">→</span>Compliance-reviewed screening pack
                </li>
                <li>
                  <span className="c">→</span>Quarterly ROI report for the owner
                </li>
                <li>
                  <span className="c">→</span>Priority onboarding
                </li>
              </ul>
              <Link to="/signup" className="btn btn-lime">
                Get Agency
              </Link>
            </div>
            <div className="plan light">
              <div className="pt">Network</div>
              <div className="amt">Custom</div>
              <div className="pd">Multi-office groups and franchises.</div>
              <ul>
                <li>
                  <span className="c">→</span>Everything in Agency
                </li>
                <li>
                  <span className="c">→</span>Per-office dashboards
                </li>
                <li>
                  <span className="c">→</span>Bespoke skill-building program
                </li>
                <li>
                  <span className="c">→</span>Dedicated account lead
                </li>
              </ul>
              <a href="mailto:hello@getbillable.co.uk" className="btn btn-out">
                Talk to us
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="cta" id="cta">
        <div className="wrap">
          <h2>Give your desk back a day a week.</h2>
          <p className="sub">
            Book a 20-minute demo. We'll map your desk's biggest time sinks and show
            the exact workflows that fix them.
          </p>
          <div className="hero-cta">
            <a href="/demo/billable-platform.html" className="btn btn-fill">
              Explore the demo
            </a>
            <a href="/demo/billable-lesson.html" className="btn btn-out">
              Try a sample lesson
            </a>
            <a href="#pricing" className="btn btn-lime">
              See pricing
            </a>
          </div>
        </div>
      </div>

      <footer>
        <div className="wrap foot">
          <div className="logo">
            <span className="mk"></span>Billable
          </div>
          <div className="foot-links">
            <a href="#how">How it works</a>
            <a href="#library">Library</a>
            <a href="#pricing">Pricing</a>
            <a href="#">Privacy</a>
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '.82rem' }}>
            © 2026 Billable
          </div>
        </div>
      </footer>
    </div>
  )
}
