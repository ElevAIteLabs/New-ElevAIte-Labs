import { Link } from 'react-router-dom';
import { SITE_URL } from '../seo/siteMeta';

/**
 * Landing page for buyers outside India.
 *
 * Deliberately /global rather than /usa. A Canadian, British, Australian or
 * Singaporean buyer needs exactly the same things a US one does: pricing in
 * dollars rather than lakhs, the time difference framed as useful, and answers
 * on contracts and data handling before the first call. Naming it after one
 * country would have excluded buyers we would happily take, and Search Console
 * already shows impressions from five countries outside India.
 *
 * The rest of the site keeps its India positioning. This page does not replace
 * it, and hreflang in Seo.jsx tells Google which audience each version suits
 * rather than redirecting anyone by IP address.
 */

/**
 * Every row carries a destination. .svc-row sets cursor:pointer and reserves a
 * fourth grid column for the arrow, so a row rendered as a plain div looks
 * interactive, animates on hover and then does nothing. Rows that are genuinely
 * not destinations use .is-static instead.
 */
const CAPABILITIES = [
  {
    to: '/web-development-company-hyderabad',
    name: 'Websites and web apps',
    body: 'Fast, search-ready business sites and full web platforms in React and Next.js, designed in-house.',
    proof: 'Knowva, bee echoo Web Platform',
  },
  {
    to: '/mobile-app-development-company-india',
    name: 'Mobile apps',
    body: 'iOS and Android apps in React Native, shipped to the stores with the developer accounts in your name.',
    proof: 'Mamma Magic, Benri, bee echoo',
  },
  {
    to: '/products',
    name: 'Custom software and SaaS',
    body: 'Products with users, billing and dashboards, from the first version to scale. We run our own SaaS, Kredoo, too.',
    proof: 'Kredoo, GenZ IQ Learning',
  },
  {
    to: '/ai-automation-agency',
    name: 'AI automation and workflows',
    body: 'CRM, email, WhatsApp and spreadsheets wired together so leads, follow-ups and reports run on their own. Built on n8n, self-hosted when your data must stay in your infrastructure.',
    proof: 'Email-to-Email Workflow via Monday.com',
  },
  {
    to: '/ai-agent-development-services',
    name: 'AI agents and chatbots',
    body: 'Agents that answer, qualify and book, trained on your documents, with a person in the loop for anything that needs judgement.',
    proof: 'AI-Powered Lead Coordinator',
  },
  {
    to: '/contact?region=global',
    name: 'White-label delivery for agencies',
    body: 'More work sold than capacity to build it? Your brand on the deliverable, our engineers behind it.',
    proof: null,
  },
];

/**
 * Starting prices in USD next to typical US agency ranges. The US ranges come
 * from Clutch and 2026 agency pricing guides (Outerbox for websites, Chop Dawg
 * and Empat for app MVPs, published AI automation and retainer surveys); they
 * are deliberately broad. Our figures are starting points the founder set.
 */
const PRICES = [
  { what: 'Business website', us: '$10,000 to $50,000', ours: 'From $2,500' },
  { what: 'Mobile or web app, first version', us: '$50,000 to $150,000', ours: 'From $15,000' },
  { what: 'AI automation workflow', us: '$5,000 to $15,000', ours: 'From $2,000' },
  { what: 'AI agent or chatbot', us: '$4,000 to $20,000', ours: 'From $3,500' },
  { what: 'Dedicated monthly team', us: '$1,200 to $7,500 a month', ours: 'From $2,500 a month' },
  { what: 'Hourly rate', us: '$100 to $150', ours: '$50' },
];

/** Plain facts, kept identical to the Organization schema and llms.txt. */
const FACTS = [
  ['Company', 'ElevAIte Labs, software development and AI company'],
  ['Based in', 'HITEC City, Hyderabad, India (IST, UTC+5:30)'],
  ['Founded', '2025'],
  ['Serves', 'United States, Canada, United Kingdom, Australia, Singapore, India'],
  ['Builds', 'Websites, web apps, mobile apps, custom software and SaaS, AI automation, AI agents'],
  ['Track record', '35+ projects shipped for 30+ clients across 10+ industries'],
  ['Contracts', 'Mutual NDA, MSA and a statement of work per project; DPA before production data'],
  ['Payment', 'USD by bank transfer, Wise or Payoneer; net 15 or net 30'],
  ['Response time', 'Within one business day'],
  ['Contact', 'contact@elevaitelabs.in, WhatsApp +91 75699 54054'],
];

const FAQS = [
  {
    q: 'How does the time difference actually work?',
    a: 'India Standard Time is 9.5 to 12.5 hours ahead of the continental United States, and 4.5 to 5.5 ahead of the UK and Europe. In practice that means work you brief at the end of your day is progressing while you sleep and waiting for review when you start. We hold a fixed overlap window each day, usually your early morning, for anything that needs a live conversation. Teams who have not worked this way before tend to expect it to be a cost and find it is closer to a second shift.',
  },
  {
    q: 'Who owns the code and the workflows?',
    a: 'You do, from the first commit. The repository, the hosting accounts, the domain and the database are in your name rather than ours. Self-hosted n8n means your workflows keep running whether or not you continue working with us, and there is no proprietary layer you would have to rebuild if you moved to another provider.',
  },
  {
    q: 'Where is our data processed and stored?',
    a: 'Wherever you require. We deploy to your cloud accounts by default, so a US client running on AWS us-east-1 has nothing leaving that region. Where a workflow calls a language model, we will tell you which provider and what is sent before it is built, and we can restrict processing to providers with the residency commitments your policy requires. We sign NDAs before scoping and a data processing agreement before any production data is involved.',
  },
  {
    q: 'What about GDPR and CCPA?',
    a: 'We build to the requirement you are subject to rather than assuming one. In practice that means data minimisation in the workflow design, no personal data in logs or analytics, a documented processing basis, and deletion paths that actually work. We are a processor rather than a controller in most engagements, and we will sign the corresponding agreement.',
  },
  {
    q: 'How do we contract and pay?',
    a: 'A mutual NDA, then a master services agreement with a statement of work per project. Fixed fee where scope is clear, monthly retainer where the work is continuous. We invoice in US dollars and receive payment by international bank transfer, Wise or Payoneer. Net 15 or net 30, whichever your finance team prefers.',
  },
  {
    q: 'What does a first engagement look like?',
    a: 'A 30-minute call to understand what you need and whether it is worth building, then a written scope with a fixed price and a delivery date. Automation workflows usually take days, websites a few weeks, and app first versions a few months. Most of the effort is not construction, it is mapping the current process honestly, including the exceptions your team handles without noticing they handle them.',
  },
  {
    q: 'Why work with a team in India rather than one locally?',
    a: 'Cost is the obvious answer and the least interesting one. The substantive reasons are the overnight cycle, one team that covers web, mobile and AI so nothing is handed between vendors, and fixed prices agreed before work starts. If you want someone in the room, we are the wrong choice and we will say so on the first call.',
  },
];

const Global = () => {
  const canonical = `${SITE_URL}/global`;

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${canonical}#service`,
    serviceType: 'Software development, mobile apps and AI automation',
    name: 'Software Development and AI for International Teams',
    provider: { '@id': `${SITE_URL}/#organization` },
    // India stays in the list. This page adds markets rather than replacing
    // the positioning the rest of the site is built on.
    areaServed: [
      { '@type': 'Country', name: 'United States' },
      { '@type': 'Country', name: 'Canada' },
      { '@type': 'Country', name: 'United Kingdom' },
      { '@type': 'Country', name: 'Australia' },
      { '@type': 'Country', name: 'Singapore' },
      { '@type': 'Country', name: 'India' },
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Services for international clients',
      itemListElement: CAPABILITIES.map((c) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: c.name },
      })),
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <>
      <script
        data-seo="1"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
      <script
        data-seo="1"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <style>{`
        .gl { font-size: 16px; color: var(--body); }
        .gl * { box-sizing: border-box; min-width: 0; }
        section.gl-sec { padding: 0; }
        .gl h1, .gl h2, .gl h3 { font-family: var(--display); color: var(--text); letter-spacing: -0.025em; line-height: 1.05; margin: 0; font-weight: 700; }
        .gl p { margin: 0; }
        .gl-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 52px; padding: 0 24px; border-radius: 12px; font-weight: 700; font-size: 16px; text-decoration: none; white-space: nowrap; transition: transform .2s var(--ease-out), box-shadow .2s; }
        .gl-btn:hover { transform: translateY(-2px); }
        .gl-btn.blue { background: var(--accent); color: #fff; box-shadow: 0 10px 24px -12px rgba(30,136,229,.8); }
        .gl-btn.line { color: var(--text); border: 1.5px solid var(--text); }
        .gl-btn.ink { background: var(--text); color: #fff; }
        .gl-btn.white { background: #fff; color: var(--text); }

        .gl-hero { display: grid; grid-template-columns: minmax(0,6fr) minmax(0,5fr); gap: 56px; align-items: center; padding-top: 64px; padding-bottom: 64px; }
        .gl-chip { display: inline-flex; align-items: center; padding: 6px 12px; border-radius: 99px; background: #fff; border: 1px solid var(--border); font-size: 14px; font-weight: 600; color: var(--text); margin-bottom: 22px; }
        .gl-hero h1 { font-size: clamp(38px, 4.4vw, 56px); }
        .gl-hero .lede { font-size: 18px; line-height: 1.6; max-width: 580px; margin: 22px 0 26px; }
        .gl-ctas { display: flex; gap: 12px; flex-wrap: wrap; }
        .gl-trust { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 14px 24px; margin-top: 30px; max-width: 560px; }
        .gl-trust span { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 600; color: var(--text); }
        .gl-trust svg { flex: none; }
        .gl-cycle { background: var(--text); border-radius: 24px; padding: 28px; color: #E8E6E1; display: flex; flex-direction: column; gap: 18px; }
        .gl-cycle h2 { color: #fff; font-size: 24px; line-height: 1.15; }
        .gl-step { display: flex; gap: 14px; align-items: flex-start; font-size: 15px; }
        .gl-step b { flex: none; width: 84px; font-size: 13px; color: #7FB8F0; padding-top: 2px; }
        .gl-night { min-height: 44px; border-radius: 12px; background: linear-gradient(90deg, #1E88E5, #1565C0); display: flex; align-items: center; padding: 10px 16px; font-weight: 700; color: #fff; font-size: 14.5px; gap: 10px; }
        .gl-cycle small { font-size: 13.5px; color: #9A968D; border-top: 1px solid #2C2C2C; padding-top: 14px; }

        section.gl-band { padding: 80px 0; }
        .gl-band.tint { background: #F2F0EA; }
        .gl-band.white { background: #fff; border-top: 1px solid var(--border); }
        .gl-h2 { font-size: clamp(30px, 3.4vw, 42px); }
        .gl-sub { font-size: 16px; margin: 12px 0 32px; max-width: 640px; line-height: 1.6; }
        .gl-caps { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 18px; }
        .gl-cap { background: #fff; border: 1px solid var(--border); border-radius: 18px; padding: 24px; display: flex; flex-direction: column; gap: 10px; color: inherit; text-decoration: none; transition: transform .25s var(--ease-out), box-shadow .25s, border-color .2s; }
        .gl-cap:hover { transform: translateY(-3px); border-color: var(--accent); box-shadow: 0 20px 40px -26px rgba(30,136,229,.55); }
        .gl-cap h3 { font-size: 21px; }
        .gl-cap p { font-size: 15px; line-height: 1.55; }
        .gl-proof { margin-top: auto; padding-top: 12px; border-top: 1px dashed var(--border); font-size: 13.5px; color: var(--accent-deep); font-weight: 600; }
        .gl-cap.dark { background: var(--text); border-color: var(--text); }
        .gl-cap.dark h3 { color: #fff; } .gl-cap.dark p { color: #BDB9B0; }
        .gl-cap.dark .gl-proof { color: #7FB8F0; border-color: #2C2C2C; }

        .gl-split { display: grid; grid-template-columns: minmax(0,4fr) minmax(0,7fr); gap: 56px; align-items: start; }
        .gl-split .gl-btn { margin-top: 20px; }
        .gl-table-card { background: #fff; border: 1px solid var(--border); border-radius: 20px; padding: 8px 24px; overflow-x: auto; }
        .gl-price { width: 100%; border-collapse: collapse; font-size: 15.5px; }
        .gl-price th { text-align: left; padding: 16px 12px 12px 0; font-size: 13.5px; color: #6F6A60; font-weight: 600; }
        .gl-price td { padding: 14px 12px 14px 0; border-top: 1px solid #EEEBE4; }
        .gl-price td:first-child { font-weight: 600; color: var(--text); }
        .gl-price td:nth-child(2) { color: #6F6A60; }
        .gl-price td:last-child { font-family: var(--display); font-weight: 700; font-size: 19px; color: var(--accent-deep); white-space: nowrap; padding-right: 0; }
        .gl-src { font-size: 12.5px; color: #6F6A60; padding: 12px 0 14px; }

        .gl-stats { border-bottom: 1px solid var(--border); }
        .gl-stats .wrap { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 24px; padding-top: 56px; padding-bottom: 56px; }
        .gl-stats strong { display: block; font-family: var(--display); font-size: 44px; color: var(--text); line-height: 1.1; }

        .gl-facts { width: 100%; border-collapse: collapse; font-size: 15.5px; }
        .gl-facts th { text-align: left; font-weight: 700; color: var(--text); padding: 14px 20px 14px 0; width: 180px; vertical-align: top; border-bottom: 1px solid var(--border); white-space: nowrap; }
        .gl-facts td { padding: 14px 0; border-bottom: 1px solid var(--border); }

        .gl-faq { border-top: 1px solid var(--border); padding: 22px 0; }
        .gl-faq:last-child { border-bottom: 1px solid var(--border); }
        .gl-faq h3 { font-size: 19px; margin-bottom: 8px; }
        .gl-faq p { font-size: 16px; line-height: 1.65; }

        section.gl-end { background: var(--accent); padding: 72px 0; }
        .gl-end .wrap { display: flex; justify-content: space-between; align-items: center; gap: 32px; flex-wrap: wrap; }
        .gl-end h2 { color: #fff; font-size: clamp(30px, 3.6vw, 44px); margin-bottom: 10px; }
        .gl-end p { color: #E3F0FC; font-size: 17px; max-width: 640px; }
        .gl-more { margin-top: 20px; font-size: 15px; color: #E3F0FC; }
        .gl-more a { color: #fff; text-decoration: underline; }

        .gl a:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
        @media (max-width: 900px) {
          .gl-hero, .gl-split { grid-template-columns: minmax(0,1fr); gap: 32px; }
          .gl-hero { padding-top: 40px; padding-bottom: 48px; }
          .gl-caps { grid-template-columns: minmax(0,1fr); }
          .gl-stats .wrap { grid-template-columns: repeat(2, minmax(0,1fr)); padding-top: 40px; padding-bottom: 40px; }
          section.gl-band { padding: 56px 0; }
          .gl-table-card { padding: 4px 16px; }
          .gl-facts th { width: auto; white-space: normal; padding-right: 12px; }
        }
        @media (max-width: 560px) {
          .gl-trust { grid-template-columns: minmax(0,1fr); }
          .gl-ctas .gl-btn { width: 100%; }
          .gl-price thead { display: none; }
          .gl-price tr { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 2px 12px; padding: 14px 0; border-top: 1px solid #EEEBE4; }
          .gl-price tbody tr:first-child { border-top: 0; }
          .gl-price td { border: 0; padding: 0; }
          .gl-price td:nth-child(2) { grid-column: 1 / -1; grid-row: 2; font-size: 13.5px; }
          .gl-price td:nth-child(2)::before { content: "Typical US agency: "; }
          .gl-price td:last-child { font-size: 17px; text-align: right; }
          .gl-facts th, .gl-facts td { display: block; border: 0; padding: 0; }
          .gl-facts tr { display: block; padding: 12px 0; border-bottom: 1px solid var(--border); }
          .gl-facts td { padding-top: 2px; }
        }
        @media (prefers-reduced-motion: reduce) { .gl * { transition: none !important; } }
      `}</style>

      <div className="gl">
        {/* Hero: every button goes to /contact. The overnight cycle sits on the right. */}
        <section className="gl-sec">
          <div className="wrap gl-hero">
            <div>
              <span className="gl-chip">For teams in the US, UK, Canada, Australia and Singapore</span>
              <h1>Your software team in India. Websites, apps and AI, built while you sleep.</h1>
              <p className="lede">Brief us at the end of your day and review the work in your morning. Fixed prices in US dollars, a fraction of US agency rates, and you own every line of code.</p>
              <div className="gl-ctas">
                <Link className="gl-btn blue" to="/contact?region=global">Get a fixed-price quote
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </Link>
                <Link className="gl-btn line" to="/contact?region=global">Book a 30-minute call</Link>
              </div>
              <div className="gl-trust">
                <span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E88E5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" /><path d="M9 12l2 2 4-4" /></svg>NDA before scoping</span>
                <span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E88E5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12" /></svg>You own the code</span>
                <span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E88E5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" /></svg>USD via Wise, Payoneer or wire</span>
                <span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E88E5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>Reply within one business day</span>
              </div>
            </div>

            <div className="gl-cycle">
              <h2>The time difference is a second shift, not a delay.</h2>
              <div className="gl-step"><b>5 pm ET</b><span>You send the brief before you log off.</span></div>
              <div className="gl-night">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
                Our team builds it while you sleep
              </div>
              <div className="gl-step"><b>7:30 am ET</b><span>Overlap window for a quick live call if needed.</span></div>
              <div className="gl-step"><b>9 am ET</b><span>The work is waiting for your review.</span></div>
              <small>India is 9.5 to 12.5 hours ahead of the continental US and 4.5 to 5.5 hours ahead of the UK.</small>
            </div>
          </div>
        </section>

        {/* Services, each with a shipped project */}
        <section className="gl-sec gl-band white">
          <div className="wrap">
            <h2 className="gl-h2">Everything you would hire a software agency for.</h2>
            <p className="gl-sub">Each service names a project we shipped, so you can judge the work before the first call.</p>
            <div className="gl-caps">
              {CAPABILITIES.map((c) => (
                <Link className={`gl-cap${c.proof ? '' : ' dark'}`} to={c.to} key={c.name}>
                  <h3>{c.name}</h3>
                  <p>{c.body}</p>
                  <span className="gl-proof">{c.proof ? `Proof: ${c.proof}` : 'NDA and MSA before any work'}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing next to US agency ranges */}
        <section className="gl-sec gl-band tint">
          <div className="wrap gl-split">
            <div>
              <h2 className="gl-h2">US agency quality at a fraction of US agency prices.</h2>
              <p className="gl-sub" style={{ marginBottom: 0 }}>Every project gets a written scope and a fixed price before any work starts. No hourly surprises.</p>
              <Link className="gl-btn blue" to="/contact?region=global">Get my fixed price</Link>
            </div>
            <div className="gl-table-card">
              <table className="gl-price">
                <thead>
                  <tr><th scope="col">What you need</th><th scope="col">Typical US agency</th><th scope="col">ElevAIte Labs</th></tr>
                </thead>
                <tbody>
                  {PRICES.map((r) => (
                    <tr key={r.what}><td>{r.what}</td><td>{r.us}</td><td>{r.ours}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="gl-src">US ranges from Clutch and 2026 agency pricing guides. Your quote depends on scope.</p>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="gl-sec gl-stats">
          <div className="wrap">
            <div><strong>35+</strong>projects shipped since 2025</div>
            <div><strong>30+</strong>clients</div>
            <div><strong>10+</strong>industries</div>
            <div><strong>1,000+</strong>hours automated every week</div>
          </div>
        </section>

        {/* Plain facts AI assistants can quote */}
        <section className="gl-sec gl-band">
          <div className="wrap gl-split">
            <div>
              <h2 className="gl-h2">ElevAIte Labs at a glance.</h2>
              <p className="gl-sub">The short version, if you are comparing agencies.</p>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="gl-facts">
                <tbody>
                  {FACTS.map(([k, v]) => (
                    <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="gl-sec gl-band white">
          <div className="wrap gl-split">
            <h2 className="gl-h2">Questions buyers ask before the first call.</h2>
            <div>
              {FAQS.map((f) => (
                <div className="gl-faq" key={f.q}>
                  <h3>{f.q}</h3>
                  <p>{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section className="gl-sec gl-end">
          <div className="wrap">
            <div>
              <h2>Brief us tonight. Review it tomorrow.</h2>
              <p>Tell us what you need in about a minute. You get a scope, a fixed price and a date within one business day.</p>
              <p className="gl-more">Or see the <Link to="/work">projects we have shipped</Link>.</p>
            </div>
            <div className="gl-ctas">
              <Link className="gl-btn ink" to="/contact?region=global">Get a fixed-price quote</Link>
              <Link className="gl-btn white" to="/contact?region=global">Book a call</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Global;
