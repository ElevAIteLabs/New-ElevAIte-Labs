import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QuizModal from '../components/QuizModal';
import MediaOrTile from '../components/MediaOrTile';
import ReelCard from '../components/ReelCard';
import { IS_PRERENDER } from '../seo/prerender';

/** Kredoo's live WhatsApp demo, the same link kredoo.in uses. */
const KREDOO_DEMO_URL = 'https://wa.me/917989174629?text=Hi!%20I%20want%20to%20try%20the%20live%20demo';

/**
 * Instagram reels shown in the Learn section.
 *
 * These were four instagram.com/reel/ID/embed/ iframes. That rendered
 * Instagram's own chrome inside our page (like and comment icons, "Add a
 * comment...", a likes count), stacked a second play button on top of theirs,
 * and swallowed clicks meant for the wrapping link. Four third-party frames
 * also loaded their tracking on first paint, on the homepage.
 *
 * Now a facade: our own poster, our own play control, one link straight to the
 * reel. Nothing third-party loads until the visitor chooses to go there.
 *
 * poster: drop a 9:16 JPG in public/pictures/reels/ and put its path here.
 * Until then the typographic fallback renders, which is a designed state
 * rather than an empty box.
 */
const REELS = [
  {
    href: 'https://www.instagram.com/reel/DPblf0dD_T0/',
    cat: 'Automation',
    title: '5 workflows you should automate this week',
    poster: '/pictures/reels/DPblf0dD_T0.jpg',
  },
  {
    href: 'https://www.instagram.com/reel/DS7ph4rD9LM/',
    cat: 'Career',
    title: 'Become an AI engineer in 2026 - the honest path',
    poster: '/pictures/reels/DS7ph4rD9LM.jpg',
  },
  {
    href: 'https://www.instagram.com/reel/DS-PVTTjyxQ/',
    cat: 'Founders',
    title: 'Why your AI Agent is failing (and how to fix it)',
    poster: '/pictures/reels/DS-PVTTjyxQ.jpg',
  },
  {
    href: 'https://www.instagram.com/reel/DUlGdjLjWaG/',
    cat: 'Tools',
    title: 'The 6 AI tools every Indian SMB should be running',
    poster: '/pictures/reels/DUlGdjLjWaG.jpg',
  },
];

/**
 * Arkin's animated loop, layered over the static hero image.
 *
 * The image stays the LCP element and the fallback: the video is only mounted
 * after the window load event, and never for reduced motion, Save-Data, or the
 * prerender snapshot. It swaps in on its first playing frame, so a slow or
 * failed download just leaves the still in place. Frames are cropped to the
 * PNG's exact box, so the two line up without per-breakpoint offsets.
 *
 * ENTRANCE_MS waits out the slide-up in useSiteEffects (300ms delay + 900ms),
 * so the swap happens with the still at rest rather than mid-slide.
 */
const ENTRANCE_MS = 1300;

const useArkinVideo = () => {
  const [mounted, setMounted] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (IS_PRERENDER) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (navigator.connection?.saveData) return;
    // Measured from this mount, not navigation start: the entrance replays on
    // every client-side visit to /, long after the page itself loaded.
    const start = performance.now();
    let timer;
    const mount = () => {
      const wait = Math.max(0, ENTRANCE_MS - (performance.now() - start));
      timer = setTimeout(() => setMounted(true), wait);
    };
    if (document.readyState === 'complete') mount();
    else window.addEventListener('load', mount, { once: true });
    return () => {
      window.removeEventListener('load', mount);
      clearTimeout(timer);
    };
  }, []);

  return { mounted, playing, onPlaying: () => setPlaying(true) };
};

const Home = () => {
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const arkinVideo = useArkinVideo();
  const [services, setServices] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState(null);

  const apiUrl = (r) => import.meta.env.DEV ? `http://localhost:5000/${r}` : `${import.meta.env.VITE_API_URL}/${r}.php`;

  useEffect(() => {
    fetch(apiUrl('services'))
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setServices(data);
        setLoadingServices(false);
      })
      .catch(err => {
        console.error('Error fetching services:', err);
        setLoadingServices(false);
      });

    fetch(apiUrl('work'))
      .then(res => res.json())
      .then(data => {
        console.log('Home: Fetched projects:', data);
        if (Array.isArray(data)) {
          setProjects(data);
        } else {
          setProjectsError('Invalid projects format received from API');
        }
        setLoadingProjects(false);
      })
      .catch(err => {
        console.error('Error fetching projects:', err);
        setProjectsError(err.message);
        setLoadingProjects(false);
      });

    // The products section is now the bespoke Kredoo module breakdown, so the
    // home page no longer needs the CMS products list. /products still uses it.
  }, []);

  useEffect(() => {
    // Typewriter effect.
    //
    // Never during the prerender: the snapshot used to catch it mid-word, so
    // the static <h1> Google and first paint got read "We Build A That Work
    // While You Sleep". Skipped for reduced motion too.
    //
    // It edits one text node's nodeValue instead of assigning textContent.
    // textContent throws the text node away and makes a new one every tick,
    // and session replay (Clarity) mis-ordered those add/remove mutations into
    // garbage like "AI AutAAAAI". A characterData change replays cleanly.
    if (IS_PRERENDER) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const target = document.getElementById("tw-target");
    if (target) {
      const words = ["AI Systems", "AI Automations", "AI Agents", "Applications"];
      let wordIdx = 0, charIdx = 0, deleting = false;
      let timer;
      let node = target.firstChild;
      if (!node || node.nodeType !== Node.TEXT_NODE || target.childNodes.length !== 1) {
        target.textContent = '';
        node = target.appendChild(document.createTextNode(words[0]));
      }
      const setText = (t) => { node.nodeValue = t; };

      function tick() {
        const word = words[wordIdx % words.length];
        if (!deleting) {
          setText(word.slice(0, charIdx + 1));
          charIdx++;
          if (charIdx === word.length) {
            deleting = true;
            timer = setTimeout(tick, 2000);
            return;
          }
          timer = setTimeout(tick, 100);
        } else {
          setText(word.slice(0, charIdx - 1));
          charIdx--;
          if (charIdx === 0) {
            deleting = false;
            wordIdx++;
          }
          timer = setTimeout(tick, 55);
        }
      }
      timer = setTimeout(tick, 800);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <>
      {/* ===== HERO ===== */}
      <section className="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div className="hero-left">
              <span className="tag fade-up">AI Agency · Hyderabad, India</span>
              <h1 className="hero-headline">We Build<br /><em><span id="tw-target">AI Systems</span><span className="tw-cursor"></span></em><br />That Work While You Sleep</h1>
              <p className="hero-sub">ElevAIte Labs builds AI automations, mobile apps, and web platforms that help businesses save time, close more leads, and scale faster.</p>
              <div className="hero-cta-row fade-up">
                <Link to="/contact" className="btn btn-primary">Book a Call</Link>
                <Link to="/work" className="btn btn-ghost">See Our Work</Link>
              </div>
              <div className="hero-stats fade-up">
                <span>35+ Projects</span><span className="dot"></span>
                <span>20+ Clients</span><span className="dot"></span>
                <span>1000+ Hours Automated</span>
              </div>
            </div>
            <div className="arkin-hero-wrap">
              <div className="arkin-glow"></div>
              {/* Intrinsic size is 941x1672 - square attributes reserved a box
                  that collapsed on decode, shifting the LCP element. */}
              <div className={`arkin-hero-figure${arkinVideo.playing ? ' is-playing' : ''}`}>
                <img src="/pictures/arkin.webp" alt="Arkin - ElevAIte Labs mascot" className="arkin-hero-img" width="349" height="620" fetchPriority="high" />
                {arkinVideo.mounted && (
                  <video
                    className="arkin-hero-video"
                    autoPlay
                    muted
                    loop
                    playsInline
                    aria-hidden="true"
                    onPlaying={arkinVideo.onPlaying}
                  >
                    {/* MP4 only: the VP9 encode came out larger than H.264 here. */}
                    <source src="/videos/arkin-hero.mp4" type="video/mp4" />
                  </video>
                )}
              </div>

              {/* The six service lines, revealed once after LCP settles.
                  Absolutely positioned, so it adds no page height. Static on
                  purpose: the hero must render without waiting on the API.
                  Keep in sync with the Services page if a line changes. */}
              <div className="hero-run" role="img" aria-label="The six things ElevAIte Labs builds: AI automation and workflows, web and mobile apps, custom AI agents, lead generation systems, AI content creation, and AI strategy consulting.">
                {[
                  ['AI Automation', 'Agents that read, decide, act'],
                  ['Web & Mobile Apps', 'iOS, Android and web'],
                  ['Custom AI Agents', 'On WhatsApp, web and Slack'],
                  ['Lead Generation', 'Sourced, warmed, booked'],
                  ['AI Content', 'Trained on your brand voice'],
                  ['AI Strategy', 'A 90-day roadmap'],
                ].map(([title, sub]) => (
                  <div className="hrun-step" key={title}>
                    <span className="hrun-dot"></span>
                    <div className="hrun-body">
                      <b>{title}</b>
                      <span>{sub}</span>
                    </div>
                  </div>
                ))}
                <div className="hrun-foot">Six service lines &middot; shipped in weeks</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== ABOUT TEASER ===== */}
      <section style={{ background: 'var(--card)' }}>
        <div className="wrap">
          <div className="about-grid">
            <div className="about-proof fade-up">
              <div className="proof-stats">
                <div>
                  <span className="proof-num">35+</span>
                  <span className="proof-label">Projects shipped<br />since 2025</span>
                </div>
                <div>
                  <span className="proof-num">20+</span>
                  <span className="proof-label">Clients across<br />10+ industries</span>
                </div>
                <div>
                  <span className="proof-num">1,000+</span>
                  <span className="proof-label">Hours automated<br />every week</span>
                </div>
              </div>

              <div className="proof-team">
                {/* Per-image crop: these three portraits have different aspect
                    ratios (900x1600 vs ~1100x1400), so one shared position
                    beheads the tallest of them. */}
                <div className="proof-faces">
                  <img src="/pictures/shanmukh.jpeg" alt="Ramachandruni Anjaneya Shanmukh" loading="lazy" style={{ objectPosition: 'center 18%' }} />
                  <img src="/pictures/vishnu.jpeg" alt="Vishhnu Saai Gudise" loading="lazy" style={{ objectPosition: 'center 22%' }} />
                  <img src="/pictures/premsai.jpg" alt="Premsai Kilaru" loading="lazy" style={{ objectPosition: 'center 20%' }} />
                </div>
                <p>The people you meet on the call are the people writing the code. No layers, no handoffs.</p>
              </div>

              <div className="proof-tools">
                <span className="proof-label">Built on the stack you already use</span>
                <div className="proof-logos">
                  <img src="/pictures/n8n.png" alt="n8n" loading="lazy" />
                  <img src="/pictures/zapier.png" alt="Zapier" loading="lazy" />
                  <img src="/pictures/Make_Logo.jpg" alt="Make" loading="lazy" />
                  <img src="/pictures/WhatsApp_Logo_green.svg" alt="WhatsApp Business" loading="lazy" />
                </div>
              </div>
            </div>
            <div className="about-copy fade-up">
              <span className="tag">About Us</span>
              <h2 className="display">Why Businesses in India Choose ElevAIte Labs</h2>
              <p>We're an AI-first studio based in Hyderabad, working with founders and operators who want results - not slideware. Our team blends senior product engineers with applied-AI specialists, so the things we build actually ship and stay shipped.</p>
              <p>Local context matters. We understand the speed, scrappiness, and regulatory texture of Indian businesses, and we pair that with global engineering standards. The outcome: AI systems that fit your operation, not the other way around.</p>
              <Link to="/about" className="link-arrow">Learn More About Us <span className="arrow">→</span></Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SERVICES ===== */}
      <section>
        <div className="wrap">
          <div className="fade-up">
            <span className="tag">What We Do</span>
            <h2 className="display" style={{ maxWidth: '800px' }}>Everything Your Business Needs to Go AI-First</h2>
          </div>
          <div className="svc-list fade-up">
            {loadingServices ? (
              <div style={{ padding: '20px', color: 'var(--body)' }}>Loading services...</div>
            ) : services.length > 0 ? (
              services.map((svc, index) => (
                <Link className="svc-row" to="/services" key={svc.id || index}>
                  <div className="svc-num">{(index + 1).toString().padStart(2, '0')}</div>
                  <div className="svc-title">{svc.title}</div>
                  <div className="svc-desc">{svc.description}</div>
                  <div className="svc-arrow">→</div>
                </Link>
              ))
            ) : (
              <div style={{ padding: '20px', color: 'var(--body)' }}>No services found.</div>
            )}
          </div>
        </div>
      </section>
      {/* ===== KREDOO TEASER ===== */}
      <section style={{ background: 'var(--text)', color: '#fff', overflow: 'hidden' }}>
        <div className="wrap">
          <div className="kredoo-teaser-grid">
            <div className="fade-up">
              <span className="tag" style={{ color: 'var(--accent)' }}>Our Flagship Product</span>
              <h2 className="display" style={{ color: '#fff', marginBottom: '24px' }}>Meet Kredoo: WhatsApp automation that replies, books and sells</h2>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '19px', marginBottom: '32px', maxWidth: '540px' }}>Kredoo runs your business on WhatsApp: an AI agent that answers from your own information, no-code automation flows, broadcast campaigns, product catalogs and a shared team inbox, with a CRM built in.</p>
              <ul className="kredoo-points">
                <li>Every lead from your Meta and Google ads gets a WhatsApp reply in seconds</li>
                <li>The AI agent answers day and night, and hands the chat to your team when a person is needed</li>
                <li>Official Meta Tech Provider, live the same day, with no markup on Meta&rsquo;s message charges</li>
              </ul>
              <div className="hero-cta-row">
                <a href="https://kredoo.in/signup" target="_blank" rel="noopener noreferrer" className="btn btn-primary">Start free, 14 days →</a>
                <a href={KREDOO_DEMO_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ color: '#fff', borderColor: '#fff' }}>Try the live demo</a>
              </div>
            </div>
            <div className="kredoo-teaser-visual fade-up">
              {/* A WhatsApp conversation rather than a dashboard screenshot:
                  Kredoo now sells as WhatsApp automation, so the proof is the
                  chat itself. Mirrors the example on kredoo.in. */}
              <div className="kt-phone" role="img" aria-label="Example WhatsApp chat: a customer replies to an Instagram ad, Kredoo's AI agent answers with the price, and the trip is booked through a WhatsApp Flow">
                <div className="kt-head">
                  <span className="kt-avatar">S</span>
                  <div>
                    <strong>Sunrise Holidays</strong>
                    <span>Example business · online</span>
                  </div>
                </div>
                <div className="kt-chat">
                  <div className="kt-chip">📣 Replying to your Instagram ad · Goa Holiday Packages</div>
                  <div className="kt-msg them">Hi! What&rsquo;s the price for the Goa package?<time>10:41</time></div>
                  <div className="kt-msg us"><em>AI agent</em>Hi Priya 👋 Our 3-night Goa package starts at ₹14,999 per person, hotel and transfers included.<time>10:41</time></div>
                  <div className="kt-msg us">Pick a departure date and we&rsquo;ll hold your seats.<span className="kt-btn">Book now</span><time>10:41</time></div>
                  <div className="kt-msg them"><em>Booking flow</em>Trip booked · Sat 14 Nov<time>10:43</time></div>
                  <div className="kt-msg us">✅ Your trip is booked! Our travel expert will call you within 30 minutes to confirm.<time>10:43</time></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <style>{`
          .kredoo-teaser-grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 64px; align-items: center; }
          .kredoo-teaser-visual { position: relative; display: flex; justify-content: center; align-items: center; }
          .kredoo-points { list-style: none; margin: 0 0 32px; padding: 0; }
          .kredoo-points li { position: relative; padding-left: 24px; margin-bottom: 12px; font-size: 15.5px; line-height: 1.5; color: rgba(255,255,255,0.72); }
          .kredoo-points li::before { content: ""; position: absolute; left: 2px; top: 8px; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
          .kt-phone { width: 100%; max-width: 400px; border-radius: 28px; overflow: hidden; background: #0b141a; box-shadow: 0 32px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.1); }
          .kt-head { display: flex; align-items: center; gap: 12px; padding: 14px 18px; background: #075E54; color: #fff; }
          .kt-head strong { display: block; font-size: 15px; }
          .kt-head span { font-size: 12px; opacity: 0.75; }
          .kt-avatar { width: 36px; height: 36px; border-radius: 50%; background: #25D366; display: grid; place-items: center; font-weight: 700; flex-shrink: 0; }
          .kt-chat { background: #ECE5DD; padding: 16px 14px 20px; display: flex; flex-direction: column; gap: 8px; }
          .kt-chip { align-self: center; background: #fff8d6; color: #5b4b00; font-size: 11.5px; padding: 5px 10px; border-radius: 8px; text-align: center; margin-bottom: 4px; }
          .kt-msg { max-width: 82%; padding: 8px 11px 6px; border-radius: 10px; font-size: 13.5px; line-height: 1.45; color: #111; box-shadow: 0 1px 1px rgba(0,0,0,0.08); }
          .kt-msg.them { background: #fff; align-self: flex-start; border-top-left-radius: 2px; }
          .kt-msg.us { background: #D9FDD3; align-self: flex-end; border-top-right-radius: 2px; }
          .kt-msg em { display: block; font-style: normal; font-size: 11px; font-weight: 700; color: #128C7E; margin-bottom: 2px; }
          .kt-msg time { display: block; text-align: right; font-size: 10px; color: rgba(0,0,0,0.45); margin-top: 2px; }
          .kt-btn { display: block; margin-top: 8px; padding: 7px; text-align: center; border-top: 1px solid rgba(0,0,0,0.08); color: #027EB5; font-weight: 600; }
          @media (max-width: 960px) {
            .kredoo-teaser-grid { grid-template-columns: 1fr; gap: 40px; }
          }
        `}</style>
      </section>


      {/* ===== PROCESS ===== */}
      <section style={{ borderTop: '1px solid var(--border)' }}>
        <div className="wrap">
          <div className="fade-up">
            <span className="tag">Our Process</span>
            <h2 className="display" style={{ maxWidth: '720px' }}>From Idea to Automation in 4 Steps</h2>
          </div>
          <div className="process-grid">
            <div className="process-step fade-up">
              <div className="process-num">01</div>
              <h3>Discovery</h3>
              <p>We map your operation, find leverage points, and identify the AI plays with the highest ROI.</p>
            </div>
            <div className="process-step fade-up">
              <div className="process-num">02</div>
              <h3>Design</h3>
              <p>We architect the system - workflows, data, models, integrations - and lock the blueprint with you.</p>
            </div>
            <div className="process-step fade-up">
              <div className="process-num">03</div>
              <h3>Build</h3>
              <p>2–4 week sprints. You see working software every week, not Gantt charts.</p>
            </div>
            <div className="process-step fade-up">
              <div className="process-num">04</div>
              <h3>Optimize</h3>
              <p>We measure, tune, and harden. Most clients keep us on a retainer to keep compounding gains.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FEATURED WORK ===== */}
      <section style={{ background: 'var(--card)' }}>
        <div className="wrap">
          <div className="fade-up">
            <span className="tag">Our Work</span>
            <h2 className="display">Real Projects. Real Results.</h2>
          </div>
          <div className="work-grid">
            {loadingProjects ? (
              <div style={{ padding: '20px', color: 'var(--body)' }}>Loading projects...</div>
            ) : projectsError ? (
              <div style={{ padding: '20px', color: '#ef4444' }}>Error: {projectsError}</div>
            ) : projects.length > 0 ? (
              projects
                .filter(p => p.category !== 'mobile-app')
                .slice(0, 6)
                .map((project, index) => (
                  <Link className="work-card fade-up" to="/work" key={project.id || index}>
                    <div className="wc-media">
                      <MediaOrTile
                        src={project.image}
                        alt={project.title}
                        className="work-card-shot"
                        tileClassName="work-card-tile"
                      />
                    </div>
                    <div className="work-card-body">
                      <div className="industry">{project.industry}</div>
                      <h3>{project.title}</h3>
                      <div className="result">{project.description}</div>
                      <span className="wc-cta">View case study <span className="arrow">→</span></span>
                    </div>
                  </Link>
                ))
            ) : (
              <div style={{ padding: '20px', color: 'var(--body)' }}>No projects found.</div>
            )}
          </div>
          <div className="work-cta fade-up">
            <Link to="/work" className="link-arrow">View All Projects <span className="arrow">→</span></Link>
          </div>
        </div>
      </section>

      {/* ===== KREDOO MODULES ===== */}
      <section className="kmod-section">
        <div className="wrap">
          <div className="fade-up">
            <span className="tag">Inside Kredoo</span>
            <h2 className="display" style={{ maxWidth: '840px' }}>Everything your business does on WhatsApp, in one place.</h2>
            <p className="kmod-lead">The AI agent, automation flows, campaigns, catalogs, team inbox and CRM all share one WhatsApp number and one customer history. Nothing to stitch together, nothing to export.</p>
          </div>

          {/* The funnel, end to end - reveals step by step on scroll */}
          <ol className="kmod-journey fade-up">
            {[
              { n: '01', t: 'Ad click or lead form', c: 'Meta & Google ads' },
              { n: '02', t: 'WhatsApp reply in seconds', c: 'Automation' },
              { n: '03', t: 'Questions answered', c: 'AI agent' },
              { n: '04', t: 'Booked inside the chat', c: 'WhatsApp Flows' },
              { n: '05', t: 'Reminder before the visit', c: 'Automation' },
              { n: '06', t: 'Back for the next offer', c: 'Broadcast' },
            ].map((s) => (
              <li key={s.n}>
                <span className="kj-num">{s.n}</span>
                <strong>{s.t}</strong>
                <em>{s.c}</em>
              </li>
            ))}
          </ol>

          <div className="kmod-grid">
            <article className="kmod kmod--wa fade-up">
              <header className="kmod-head">
                <span className="kmod-icon kmod-icon--wa" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z" /><path d="M9 11h.01M13 11h.01M17 11h.01" /></svg>
                </span>
                <div>
                  <h3>Reply and convert</h3>
                  <span className="kmod-role">Every conversation, answered</span>
                </div>
              </header>
              <p className="kmod-pitch">An AI agent trained on your business, no-code flows and one team inbox, on the official WhatsApp Business API with your own number.</p>
              <ul className="kmod-list">
                <li><b>AI agent</b> learns from your website, documents, price lists and FAQs, answers in the customer&rsquo;s own words, and steps back the moment your team replies.</li>
                <li><b>Automation flows</b> with no code. Start from a ready-made flow for your industry, or build your own.</li>
                <li><b>WhatsApp Flows</b>: customers fill forms, pick a date and confirm a booking without leaving the chat.</li>
                <li><b>Ads to WhatsApp:</b> Meta Lead Ads and Google Ads leads get your welcome instantly. Click-to-WhatsApp chats are tagged with the ad that started them.</li>
                <li><b>Shared team inbox</b> for WhatsApp and Instagram DMs. Assign chats, add notes, switch the AI off for any chat with one tap.</li>
                <li><b>Connect in minutes</b> through Meta&rsquo;s own signup, and keep using the WhatsApp Business app on the same number.</li>
              </ul>
              <div className="kmod-proof">
                <span className="kmod-proof-label">Speed to lead</span>
                <span className="kmod-proof-value">Every new lead gets a WhatsApp reply in seconds, day or night.</span>
              </div>
            </article>

            <article className="kmod kmod--wa fade-up">
              <header className="kmod-head">
                <span className="kmod-icon kmod-icon--wa" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
                </span>
                <div>
                  <h3>Sell and bring back</h3>
                  <span className="kmod-role">Campaigns, catalogs, reminders</span>
                </div>
              </header>
              <p className="kmod-pitch">Reach opted-in customers, take orders inside the chat and follow up on schedule, so nobody has to remember to send anything.</p>
              <ul className="kmod-list">
                <li><b>Broadcast campaigns</b> to thousands of opted-in contacts. Import from Excel or CSV, add images and buttons.</li>
                <li><b>Sent, delivered, read and replied</b> tracked for every recipient. Retry the failures and move repliers straight into your pipeline.</li>
                <li><b>Template manager:</b> create templates, submit them to Meta and track approval in one screen.</li>
                <li><b>Catalogs and orders:</b> show products inside WhatsApp, take orders and send order updates automatically.</li>
                <li><b>Reminders and follow-ups:</b> appointment reminders, payment nudges and follow-ups that go out on schedule.</li>
                <li><b>Ad feedback:</b> tell Meta which chats became customers, so your ads find more like them.</li>
              </ul>
              <div className="kmod-proof">
                <span className="kmod-proof-label">No markup</span>
                <span className="kmod-proof-value">Meta bills you directly for each message at its own rate. Kredoo never adds a margin.</span>
              </div>
            </article>
          </div>

          <div className="kmod-shared fade-up">
            <h4>One WhatsApp number, with a CRM built in</h4>
            <ul>
              <li>Every chat becomes a lead with its full history</li>
              <li>Pipeline stages, bookings and the ad that brought each customer</li>
              <li>Instagram DMs and comment-to-DM in the same inbox</li>
              <li>Ready-made flows for real estate, clinics, travel, salons, restaurants and more</li>
              <li>Unlimited team members, automation flows and leads on one plan</li>
              <li>REST API and webhooks to send messages and sync leads from your systems</li>
            </ul>
            <div className="kmod-cta">
              <a href="https://kredoo.in/signup" target="_blank" rel="noopener noreferrer" className="btn btn-primary">Start free, 14 days &rarr;</a>
              <a href={KREDOO_DEMO_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Try the live demo on WhatsApp</a>
            </div>
          </div>
        </div>
      </section>

      {/* ===== LEARN / REELS ===== */}
      <section className="learn-section">
        <div className="wrap">
          <div className="fade-up">
            <span className="tag">Learn With Us</span>
            <h2 className="display">Free AI Education for Professionals &amp; Students</h2>
          </div>
          <div className="reels-row">
            {REELS.map((r) => <ReelCard key={r.href} {...r} />)}
          </div>
          <div className="work-cta fade-up">
            <a className="link-arrow" href="https://www.instagram.com/elevaite_labs" target="_blank" rel="noopener noreferrer">Follow us on Instagram <span className="arrow">→</span></a>
          </div>
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      {/* <section>
        <div className="wrap">
          <div className="fade-up">
            <span className="tag">What Clients Say</span>
            <h2 className="display">Results That Speak for Themselves</h2>
          </div>
          <div className="testimonials-grid">
            <div className="testimonial-card fade-up">
              <div className="quote-mark">"</div>
              <p className="quote">ElevAIte rebuilt our entire lead funnel in 5 weeks. We went from manually chasing 30 leads a day to converting 3× more without adding headcount.</p>
              <div className="testimonial-meta">
                <div className="name">Aarav Reddy</div>
                <div className="role">Co-founder</div>
                <div className="company">Nivasa Homes</div>
              </div>
            </div>
            <div className="testimonial-card fade-up">
              <div className="quote-mark">"</div>
              <p className="quote">They don't sell hype. They asked the right questions, scoped tightly, and shipped a WhatsApp bot that genuinely talks like our front-desk team.</p>
              <div className="testimonial-meta">
                <div className="name">Dr. Priya Iyer</div>
                <div className="role">Operations Director</div>
                <div className="company">Apex Clinics</div>
              </div>
            </div>
            <div className="testimonial-card fade-up">
              <div className="quote-mark">"</div>
              <p className="quote">A rare agency that pairs design taste with serious engineering. Our app launched on time and the AI features feel native, not bolted on.</p>
              <div className="testimonial-meta">
                <div className="name">Rohan Mehta</div>
                <div className="role">Founder &amp; CEO</div>
                <div className="company">Chai Pani</div>
              </div>
            </div>
          </div>
        </div>
      </section> */}

      {/* ===== QUIZ CTA ===== */}
      <section className="cta-quiz">
        <div className="wrap">
          <div className="fade-up">
            <span className="tag">Free Assessment</span>
            <h2>Is Your Business AI-Ready?</h2>
            <p>Take our free 2-minute quiz and find out exactly where AI can save you time and money.</p>
            <button className="btn btn-light" onClick={() => setIsQuizOpen(true)}>Take the Free Quiz →</button>
          </div>
        </div>
      </section>

      <QuizModal isOpen={isQuizOpen} onClose={() => setIsQuizOpen(false)} />
    </>
  );
};

export default Home;
