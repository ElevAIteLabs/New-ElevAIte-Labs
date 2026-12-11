/**
 * GA4 events. Every call tolerates gtag being absent (dev, localhost and the
 * prerender have no tag), and none of them carries personal data: GA4 forbids
 * it, and the enquiry itself already lives in the leads table and in Kredoo.
 *
 * Events sent from here (mark the starred ones as key events in GA4):
 *   generate_lead *       contact form saved, or Arkin captured a lead (method)
 *   whatsapp_click *      any wa.me / api.whatsapp.com link
 *   phone_click *         any tel: link
 *   email_click           any mailto: link
 *   contact_cta_click     any internal link to /contact (the step before a lead)
 *   kredoo_click          any link out to kredoo.in (product interest)
 *   contact_form_start    first interaction with the contact form
 *   contact_step          each forward step of the form (step_number, step_name)
 *   call_requested *      a call slot picked after the enquiry was saved
 *   call_skipped          the call step skipped
 *                         (all four carry form_region: global | india)
 *   chat_open             Arkin opened
 *   chat_message_sent     first message a visitor sends Arkin in a session
 *   ai_referral           the visit came from an AI assistant (ai_source)
 *
 * Each click event carries link_url, link_text and page_location_path, so the
 * reports show which page and which button produced it.
 */

const gtagReady = () => typeof window !== 'undefined' && typeof window.gtag === 'function';

export const trackEvent = (name, params = {}) => {
  if (!gtagReady()) return;
  window.gtag('event', name, { page_location_path: window.location.pathname, ...params });
};

/**
 * Reports a completed enquiry to GA4 as a conversion.
 *
 * Until this existed, Key events sat at 0: the lead was safely in the
 * database, but nothing connected it back to the channel that produced it.
 */
export const trackLead = (details = {}) => trackEvent('generate_lead', { method: 'contact_form', ...details });

/* ------------------------------------------------------------------ *
 * AI assistant referrals
 * ------------------------------------------------------------------ */

// Hostnames (and utm_source values) that mean "an AI assistant sent this
// visit". ChatGPT, Perplexity and Copilot add utm_source to cited links;
// Gemini and Claude usually pass only a referrer.
const AI_SOURCES = [
  ['chatgpt', /(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$|^chatgpt\.com$/],
  ['perplexity', /(^|\.)perplexity\.ai$/],
  ['gemini', /(^|\.)gemini\.google\.com$|(^|\.)bard\.google\.com$/],
  ['copilot', /(^|\.)copilot\.microsoft\.com$|(^|\.)copilot\.cloud\.microsoft$/],
  ['claude', /(^|\.)claude\.ai$/],
  ['deepseek', /(^|\.)chat\.deepseek\.com$/],
  ['meta_ai', /(^|\.)meta\.ai$/],
  ['grok', /(^|\.)grok\.com$/],
  ['mistral', /(^|\.)chat\.mistral\.ai$/],
  ['you', /(^|\.)you\.com$/],
];

const matchAi = (value) => {
  if (!value) return null;
  const host = value.toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  const hit = AI_SOURCES.find(([, re]) => re.test(host));
  return hit ? hit[0] : null;
};

const detectAiReferral = () => {
  let flagged = false;
  try { flagged = sessionStorage.getItem('elevaite.ai_ref') === '1'; } catch { /* storage blocked */ }
  if (flagged) return;

  const params = new URLSearchParams(window.location.search);
  const source = matchAi(params.get('utm_source')) || matchAi(document.referrer);
  if (!source) return;

  trackEvent('ai_referral', { ai_source: source, landing_page: window.location.pathname });
  if (gtagReady()) window.gtag('set', 'user_properties', { ai_referred: source });
  try { sessionStorage.setItem('elevaite.ai_ref', '1'); } catch { /* not essential */ }
};

/* ------------------------------------------------------------------ *
 * Click tracking, delegated once for the whole app
 * ------------------------------------------------------------------ */

const linkText = (a) => (a.textContent || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 100);

const onClick = (e) => {
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!a) return;
  const href = a.getAttribute('href') || '';
  const params = { link_url: href.split('?')[0], link_text: linkText(a) };

  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(href)) {
    trackEvent('whatsapp_click', params);
  } else if (href.startsWith('tel:')) {
    trackEvent('phone_click', { link_text: params.link_text });
  } else if (href.startsWith('mailto:')) {
    trackEvent('email_click', { link_text: params.link_text });
  } else if (/^https?:\/\/([a-z0-9-]+\.)*kredoo\.in/i.test(href)) {
    trackEvent('kredoo_click', params);
  } else if (/^(https?:\/\/(www\.)?elevaitelabs\.in)?\/contact\/?(\?|#|$)/i.test(href)) {
    trackEvent('contact_cta_click', params);
  }
};

let started = false;

/** Call once on boot. Safe to call when the GA4 tag is absent. */
export const initSiteTracking = () => {
  if (started || typeof window === 'undefined') return;
  started = true;
  document.addEventListener('click', onClick, { capture: true });
  detectAiReferral();
};

/* ------------------------------------------------------------------ *
 * Once-per-page helpers for forms and chat
 * ------------------------------------------------------------------ */

const once = new Set();
export const trackOnce = (key, name, params) => {
  if (once.has(key)) return;
  once.add(key);
  trackEvent(name, params);
};
