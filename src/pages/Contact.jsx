import { useEffect, useMemo, useRef, useState } from 'react';
import { trackEvent, trackLead, trackOnce } from '../analytics';
import {
  ZONE_CHOICES, dayKey, detectTimeZone, isIndiaZone, longDate, monthGrid, monthTitle,
  rangeLabel, shiftMonth, shortDate, slotStarts, timeLabel, zoneAbbr, zoneCity,
} from '../lib/callSlots';

const IS_DEV = import.meta.env.DEV;
const API_URL = import.meta.env.VITE_API_URL;
const DEV_API = 'http://localhost:5000';
const ENDPOINT = IS_DEV ? `${DEV_API}/leads` : `${API_URL}/contact.php`;

/*
 * One question at a time. The data sent, the endpoint and the GA4 events are
 * the same as the old single-screen form: contact_form_start on the first
 * interaction, generate_lead only when the API confirms a real enquiry.
 *
 * Step 6 is optional: once the enquiry is saved, the visitor can pick a
 * 30-minute call slot. Nothing is lost if they skip it. The team receives the
 * request by email and replies with a Google Meet link. Visitors outside India
 * (by time zone, a $ budget, or ?region=global from the Global page) get
 * US and UK friendly hours; visitors in India get daytime IST hours.
 */

const SERVICES = [
  { title: 'AI automation', sub: 'Connect your CRM, WhatsApp, sheets and email so leads, follow-ups and reports run on their own.', tone: 'blue', icon: 'flow', wide: true },
  { title: 'AI agent or chatbot', sub: 'Answers, books, follows up', tone: 'violet', icon: 'chat' },
  { title: 'Website', sub: 'Business site or web app', tone: 'amber', icon: 'web' },
  { title: 'Mobile app', sub: 'iOS and Android', tone: 'green', icon: 'phone' },
  { title: 'Software product', sub: 'SaaS, dashboards, portals', tone: 'rose', icon: 'grid' },
  { title: 'Not sure yet', sub: "We'll help you scope it", tone: 'grey', icon: 'help', full: true },
];

const BUDGETS = {
  INR: ['Under ₹5 lakh', '₹5 to 15 lakh', '₹15 to 50 lakh', '₹50 lakh and above', 'Not sure yet'],
  USD: ['Under $6,000', '$6,000 to $18,000', '$18,000 to $60,000', '$60,000 and above', 'Not sure yet'],
};
const BUDGET_SUBS = ['Small first build or pilot', 'A solid v1, most projects', 'Bigger product, more systems', 'Long-term build or platform', "We'll suggest a sensible scope"];
const IDEAS = ['Auto-reply to leads', 'Booking assistant', 'Sales dashboard', 'Customer app'];
const STEP_LABELS = ['What to build', 'Budget', 'The idea', 'Your name', 'Where to reply', 'Call time'];
const STEPS = STEP_LABELS.length;
const DONE = STEPS + 1;
const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

// Common slips in the part after the @. A suggestion, never a silent change.
const DOMAIN_TYPOS = {
  'gmial.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.in': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yhoo.com': 'yahoo.com',
  'hotmial.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmai.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'outllook.com': 'outlook.com',
  'icloud.co': 'icloud.com', 'iclod.com': 'icloud.com', 'rediffmial.com': 'rediffmail.com',
};
const EMAIL_RE = /^[^\s@]+@([^\s@]+\.[a-z]{2,})$/i;

const Icon = ({ name }) => {
  const f = { fill: 'currentColor', fillOpacity: 0.2 };
  const p = { width: 28, height: 28, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  switch (name) {
    case 'flow': return <svg {...p}><circle cx="5" cy="6" r="2.8" {...f} /><circle cx="19" cy="6" r="2.8" {...f} /><circle cx="12" cy="18.5" r="2.8" {...f} /><path d="M7.8 6h8.4M6.5 8.4l4.2 7.6M17.5 8.4l-4.2 7.6" /></svg>;
    case 'chat': return <svg {...p}><path d="M3.5 5.5A2 2 0 0 1 5.5 3.5h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5.5 4z" {...f} /><path d="M8.5 10h.01M12 10h.01M15.5 10h.01" strokeWidth="2.8" /></svg>;
    case 'web': return <svg {...p}><rect x="2.5" y="4" width="19" height="16" rx="2.5" {...f} /><path d="M2.5 9h19" /><path d="M6 6.5h.01M8.5 6.5h.01" strokeWidth="2.4" /><path d="M7 13h6M7 16h4" /></svg>;
    case 'phone': return <svg {...p}><rect x="6.5" y="2.5" width="11" height="19" rx="2.8" {...f} /><path d="M10.8 18.5h2.4M10 5.2h4" /></svg>;
    case 'grid': return <svg {...p}><rect x="3" y="3" width="7.5" height="9" rx="1.8" {...f} /><rect x="13.5" y="3" width="7.5" height="5" rx="1.8" /><rect x="13.5" y="11" width="7.5" height="10" rx="1.8" {...f} /><rect x="3" y="15" width="7.5" height="6" rx="1.8" /></svg>;
    default: return <svg {...p}><circle cx="12" cy="12" r="9" {...f} /><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5" /><path d="M12 17.3h.01" strokeWidth="2.8" /></svg>;
  }
};

const Tick = ({ size = 14, color = '#fff', className = '' }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const Spinner = ({ color = '#fff' }) => (
  <svg className="cf-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9" /></svg>
);

/** Call slots already requested, as a Set of timestamps, or null if unknown. */
const fetchTaken = async () => {
  if (IS_DEV) return null;
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'call_slots' }),
    });
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data.taken) ? new Set(data.taken.map((iso) => Date.parse(iso))) : null;
  } catch {
    // Without the list every slot shows as free; the server still refuses a taken one.
    return null;
  }
};

/** Path of the page on this site that led here, for the team email. */
const referrerPath = () => {
  try {
    const ref = new URL(document.referrer);
    return ref.host === window.location.host && ref.pathname !== '/contact' ? ref.pathname.slice(0, 120) : '';
  } catch {
    return '';
  }
};

const Contact = () => {
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);
  const [service, setService] = useState('');
  const [chosenCurrency, setCurrency] = useState(null); // null: follow the visitor's time zone
  const [budget, setBudget] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [emailState, setEmailState] = useState('idle'); // idle | checking | ok | typo | bad
  const [emailError, setEmailError] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | success
  const [mailSent, setMailSent] = useState(true);
  const [sendError, setSendError] = useState('');
  const [leadId, setLeadId] = useState(null);

  // Region and time zone are read after mount, so the prerendered page never
  // depends on them. Until then the page renders as it does for India.
  const [visitor, setVisitor] = useState({ regionParam: null, autoRegion: 'india' });
  const { regionParam, autoRegion } = visitor;
  const [zone, setZone] = useState('Asia/Kolkata');
  const [zonePicker, setZonePicker] = useState(false);
  const [taken, setTaken] = useState(() => new Set());
  const [month, setMonth] = useState('');
  const [selDay, setSelDay] = useState('');
  const [selSlot, setSelSlot] = useState(null);
  const [bookStatus, setBookStatus] = useState('idle'); // idle | sending
  const [bookError, setBookError] = useState('');
  const [booked, setBooked] = useState(null);
  const [skippedCall, setSkippedCall] = useState(false);
  // Set when the visitor arrives from the "Book a 30-minute call" link in
  // their enquiry email: the token stands in for the email they typed.
  const [bookToken, setBookToken] = useState('');
  const [returning, setReturning] = useState(false);
  const [linkError, setLinkError] = useState('');

  const shellRef = useRef(null);
  const focusRef = useRef(null);
  const trapRef = useRef(null);
  const moved = useRef(false);
  const checkSeq = useRef(0);

  // After each move, put focus on the new question and keep it in view.
  useEffect(() => {
    if (!moved.current) return;
    const el = focusRef.current;
    if (el) el.focus({ preventScroll: true });
    const top = shellRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) shellRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);

  // Browser-only values, read once after hydration so the prerendered HTML
  // and the first client render match.
  useEffect(() => {
    const tz = detectTimeZone();
    const param = new URLSearchParams(window.location.search).get('region');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setZone(tz);
    setVisitor({
      regionParam: param === 'global' || param === 'india' ? param : null,
      autoRegion: isIndiaZone(tz) ? 'india' : 'global',
    });

    // ?book=<lead id>&t=<token>: straight to the call picker for that enquiry.
    const qs = new URLSearchParams(window.location.search);
    const bookId = Number(qs.get('book'));
    const token = qs.get('t') || '';
    if (IS_DEV || !bookId || !token) return;
    (async () => {
      try {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'booking_lead', id: bookId, t: token }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.status !== 'success') {
          setLinkError(data.message || 'This booking link has expired. Reply to our email, or send a new enquiry below.');
          return;
        }
        setName(data.name || '');
        setEmail(data.email || '');
        setPhone(data.phone || '');
        setService(data.service || '');
        setBudget(data.budget && data.budget !== 'Not specified' ? data.budget : '');
        if (data.has_message) setMessage('Sent');
        setLeadId(data.id);
        setBookToken(token);
        setReturning(true);
        setStatus('success');
        setStep(6);
        const takenNow = await fetchTaken();
        if (takenNow) setTaken(takenNow);
      } catch {
        setLinkError('We could not open your booking. Reply to our email and we will arrange a time.');
      }
    })();
  }, []);

  const baseRegion = regionParam || autoRegion;
  const currency = chosenCurrency || (baseRegion === 'global' ? 'USD' : 'INR');
  // A $ or ₹ budget is the clearest signal of which hours suit the visitor.
  const region = regionParam || (chosenCurrency ? (chosenCurrency === 'USD' ? 'global' : 'india') : autoRegion);
  const isGlobal = region === 'global';
  const inIndia = isIndiaZone(zone);

  /*
   * GA4. Every form event carries form_region (global or india), registered
   * as a custom dimension so reports split US/UK/Canada from India.
   * contact_step fires on each forward move, step_number 2 to 6, plus 7 for
   * the final screen; contact_form_start covers step 1. Together they make
   * the drop-off funnel in Explore.
   */
  const startTracking = () => trackOnce('contact_form_start', 'contact_form_start', { form_region: region });

  const go = (next) => {
    if (next > step) {
      trackEvent('contact_step', {
        step_number: next,
        step_name: next === DONE ? 'Done' : STEP_LABELS[next - 1],
        form_region: region,
      });
    }
    moved.current = true;
    setDir(next > step ? 1 : -1);
    setStep(next);
  };

  const pickThen = (setter, value) => {
    setter(value);
    setTimeout(() => go(step + 1), 380);
  };

  const firstName = name.trim().split(/\s+/)[0] || 'there';
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

  /* Email: format and typo checks here, then the server confirms the domain
     can receive mail. Returns true when the address is good to use. */
  const checkEmail = async (value = email) => {
    const e = value.trim();
    const m = EMAIL_RE.exec(e);
    if (!m) {
      setEmailState('bad');
      setEmailError("That doesn't look like an email address yet.");
      return false;
    }
    const domain = m[1].toLowerCase();
    if (DOMAIN_TYPOS[domain]) {
      setSuggestion(`${e.slice(0, e.lastIndexOf('@'))}@${DOMAIN_TYPOS[domain]}`);
      setEmailState('typo');
      return false;
    }
    if (IS_DEV) { setEmailState('ok'); return true; }
    const seq = ++checkSeq.current;
    setEmailState('checking');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check_email', email: e }),
      });
      const data = await res.json().catch(() => ({}));
      if (seq !== checkSeq.current) return false;
      if (data.ok === false) {
        setEmailState('bad');
        setEmailError(data.message || "This address can't receive mail. Please use another one.");
        return false;
      }
    } catch {
      // The server checks again on submit; a failed look-up must not block anyone.
      if (seq !== checkSeq.current) return false;
    }
    setEmailState('ok');
    return true;
  };

  const useSuggestion = () => {
    setEmail(suggestion);
    checkEmail(suggestion);
  };

  const submit = async () => {
    if (status === 'sending') return;
    setSendError('');
    const ok = emailState === 'ok' || (await checkEmail());
    if (!ok) return;

    setStatus('sending');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: '',
          role: '',
          service,
          budget: budget || 'Not specified',
          message: message.trim(),
          cf_extra: trapRef.current?.value || '',
          // For the emails only: which call hours suit them, their clock,
          // and the page that sent them here.
          region,
          tz: zone,
          page: referrerPath(),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.status !== 'success') {
        setStatus('idle');
        if (data.field === 'email') {
          setEmailState('bad');
          setEmailError(data.message);
        } else {
          setSendError(data.message || 'Something went wrong. Please email contact@elevaitelabs.in directly.');
        }
        return;
      }

      if (data.delivery && (data.delivery.mail !== 'sent' || data.delivery.webhook === 'failed')) {
        console.warn('Lead saved, but delivery had issues:', data.delivery);
      }
      setMailSent(!data.delivery || data.delivery.mail === 'sent');

      // Counted only when the API stored a real enquiry (not a honeypot catch).
      if (data.counted === true) trackLead({ service, budget: budget || 'Not specified', form_region: region });

      setLeadId(data.id ?? null);
      setStatus('success');
      if (data.counted !== false) loadTaken();
      go(data.counted === false ? DONE : 6);
    } catch (err) {
      console.error('Contact submit failed:', err);
      setStatus('idle');
      setSendError('We could not reach the server. Please email contact@elevaitelabs.in directly.');
    }
  };

  /* ---------------- Call booking ---------------- */

  const loadTaken = async () => {
    const next = await fetchTaken();
    if (next) setTaken(next);
  };

  // Only computed once the booking step is reached, so the clock never
  // affects the prerendered page.
  const starts = useMemo(() => (step >= 6 ? slotStarts(region) : []), [step, region]);
  const dayMap = useMemo(() => {
    const map = new Map();
    for (const t of starts) {
      const k = dayKey(t, zone);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(t);
    }
    return map;
  }, [starts, zone]);
  const openDays = useMemo(
    () => [...dayMap.keys()].filter((k) => dayMap.get(k).some((t) => !taken.has(t))),
    [dayMap, taken],
  );

  // The chosen day falls back to the first open one whenever the zone, the
  // region or the taken list makes it unavailable.
  const activeDay = openDays.includes(selDay) ? selDay : openDays[0] || '';
  const firstMonth = openDays.length ? openDays[0].slice(0, 7) : '';
  const lastMonth = openDays.length ? openDays[openDays.length - 1].slice(0, 7) : '';
  const shownMonth = month && month >= firstMonth && month <= lastMonth ? month : activeDay.slice(0, 7);
  const daySlots = dayMap.get(activeDay) || [];
  // A slot from another day or zone never stays selected.
  const chosenSlot = daySlots.includes(selSlot) && !taken.has(selSlot) ? selSlot : null;

  const pickDay = (k) => {
    setSelDay(k);
    setSelSlot(null);
    setBookError('');
  };

  const changeZone = (tz) => {
    setZone(tz);
    setSelSlot(null);
    setMonth('');
    setZonePicker(false);
  };

  const skipCall = () => {
    trackEvent('call_skipped', { form_region: region });
    setSkippedCall(true);
    setBooked(null);
    go(DONE);
  };

  const requestCall = async () => {
    if (!chosenSlot || bookStatus === 'sending') return;
    setBookError('');
    setBookStatus('sending');
    try {
      if (!IS_DEV) {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'book_call',
            id: leadId,
            email: email.trim(),
            t: bookToken || undefined,
            slot: new Date(chosenSlot).toISOString(),
            tz: zone,
            region,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.status !== 'success') {
          setBookStatus('idle');
          setBookError(data.message || 'We could not save that time. Please pick another, or skip and we will email you.');
          if (res.status === 409) {
            setSelSlot(null);
            loadTaken();
          }
          return;
        }
      }
      trackEvent('call_requested', { form_region: region, service });
      setBooked(chosenSlot);
      setSkippedCall(false);
      setBookStatus('idle');
      go(DONE);
    } catch (err) {
      console.error('Call booking failed:', err);
      setBookStatus('idle');
      setBookError('We could not reach the server. Please skip this step and we will email you to arrange a time.');
    }
  };

  const bookedShort = booked ? `${shortDate(booked, zone)}, ${timeLabel(booked, zone)} ${zoneAbbr(booked, zone)}` : '';
  const answers = [
    service, budget, message.trim() ? message.trim() : 'Skipped', name.trim(), email.trim(),
    booked ? bookedShort : skippedCall ? 'Skipped' : '',
  ];
  const anim = dir > 0 ? 'cf-in-fwd' : 'cf-in-back';
  const progress = step === DONE ? 100 : Math.min(100, Math.round((step - 1) * (100 / STEPS)) + 4);

  return (
    <>
      <style>{`
        .cf-shell { display: flex; flex-wrap: wrap; background: var(--bg); border-top: 1px solid var(--border); min-height: calc(100vh - 100px); scroll-margin-top: 0; }
        .cf-aside { flex: 0 1 34%; min-width: 340px; max-width: 100%; background: #0F0F0F; color: #E8E6E1; padding: 40px clamp(28px, 4vw, 64px) 32px; box-sizing: border-box; display: flex; flex-direction: column; gap: 26px; }
        .cf-aside .tag { color: #7FB8F0; }
        .cf-aside h1 { margin: 12px 0 0; font-family: var(--display); font-size: clamp(28px, 2.6vw, 36px); line-height: 1.08; color: #fff; font-weight: 600; letter-spacing: -0.02em; }
        .cf-aside .cf-lede { margin: 10px 0 0; font-size: 14.5px; line-height: 1.6; color: #A9A59C; }
        .cf-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
        .cf-steps li { display: flex; gap: 14px; }
        .cf-rail { display: flex; flex-direction: column; align-items: center; }
        .cf-dot { width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; box-sizing: border-box; border: 2px solid #3A3A3A; color: #8A857A; transition: background .35s, border-color .35s; }
        .cf-dot.done, .cf-dot.cur { background: var(--accent); border-color: var(--accent); color: #fff; }
        .cf-dot.cur { animation: cf-pulse 1.8s ease-out infinite; }
        .cf-line { width: 2px; flex: 1; min-height: 10px; margin: 4px 0; border-radius: 2px; background: #2E2E2E; transition: background .5s; }
        .cf-line.done { background: var(--accent); }
        .cf-step-text { display: flex; flex-direction: column; gap: 2px; padding: 3px 0 10px; min-width: 0; }
        .cf-step-label { font-size: 14px; color: #8A857A; transition: color .3s; }
        .cf-step-label.done { color: #E8E6E1; font-weight: 600; }
        .cf-step-label.cur { color: #fff; font-weight: 700; }
        .cf-answer { font-size: 12.5px; color: #7FB8F0; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .cf-reach { margin-top: auto; display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
        .cf-reach span { color: #8A857A; margin-bottom: 4px; }
        .cf-reach a { color: #fff; text-decoration: none; display: flex; align-items: center; gap: 10px; min-height: 40px; }
        .cf-reach a.cf-wa { gap: 14px; padding: 12px 18px 12px 12px; margin: 6px 0 8px; border-radius: 16px; background: #1A1A1A; border: 1px solid #2C2C2C; transition: border-color .2s, background .2s; }
        .cf-reach a.cf-wa:hover { border-color: #25D366; background: #14231A; color: #fff; }
        .cf-wa-logo { width: 44px; height: 44px; border-radius: 50%; background: #25D366; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 8px 18px -8px rgba(37,211,102,.8); }
        .cf-wa strong { display: block; font-size: 15.5px; color: #fff; font-weight: 700; }
        .cf-wa small { display: block; font-size: 13px; color: #A9A59C; margin-top: 2px; }
        .cf-reach a:hover { color: #7FB8F0; }
        .cf-main { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; padding: 28px clamp(24px, 4vw, 72px) 32px; box-sizing: border-box; }
        .cf-top { display: flex; align-items: center; gap: 16px; min-height: 44px; }
        .cf-back { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--border); background: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .cf-bar { flex: 1; height: 6px; border-radius: 99px; background: var(--border); overflow: hidden; }
        .cf-bar > div { height: 100%; border-radius: 99px; background: var(--accent); transition: width .6s var(--ease-out); }
        .cf-count { font-size: 13px; color: #6F6A60; min-width: 52px; text-align: right; }
        .cf-stage { flex: 1; display: flex; align-items: flex-start; padding: 24px 0 0; }
        .cf-q { width: 100%; max-width: 1040px; padding: 0; display: flex; flex-direction: column; gap: 18px; }
        .cf-kicker { margin: 0; font-size: 13px; font-weight: 700; letter-spacing: .08em; color: var(--accent-deep); }
        .cf-q h2 { margin: 0; font-family: var(--display); font-size: clamp(28px, 2.8vw, 38px); line-height: 1.1; color: var(--text); font-weight: 600; letter-spacing: -0.02em; outline: none; }
        .cf-bento { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
        .cf-bento.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cf-card { position: relative; text-align: left; padding: 24px; border-radius: 20px; cursor: pointer; font: inherit; box-sizing: border-box; display: flex; gap: 16px; background: #fff; border: 1.5px solid #ECE9E2; box-shadow: 0 1px 2px rgba(15,15,15,.04), 0 10px 28px -16px rgba(15,15,15,.14); transition: transform .25s var(--ease-out), box-shadow .25s, border-color .2s; color: inherit; }
        .cf-card.col { flex-direction: column; gap: 14px; min-height: 176px; }
        .cf-card.wide { grid-column: span 2; min-height: 176px; }
        .cf-card.full { grid-column: 1 / -1; align-items: center; border-style: dashed; }
        .cf-card.sel { border-color: var(--accent); box-shadow: 0 0 0 4px rgba(30,136,229,.13), 0 18px 36px -18px rgba(30,136,229,.55); }
        .cf-card:active { transform: scale(.98); }
        .cf-tile { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform .35s cubic-bezier(.34,1.56,.64,1); }
        .t-blue { background: #E3EFFC; color: #1565C0; box-shadow: inset 0 0 0 1px rgba(21,101,192,.14); }
        .t-violet { background: #ECE8FB; color: #5136B8; box-shadow: inset 0 0 0 1px rgba(81,54,184,.14); }
        .t-amber { background: #FBEFDF; color: #9A5200; box-shadow: inset 0 0 0 1px rgba(154,82,0,.14); }
        .t-green { background: #E2F3E8; color: #1B6E37; box-shadow: inset 0 0 0 1px rgba(27,110,55,.14); }
        .t-rose { background: #FBE6EC; color: #A3204A; box-shadow: inset 0 0 0 1px rgba(163,32,74,.14); }
        .t-grey { background: #F0EEE8; color: #4A4A4A; box-shadow: inset 0 0 0 1px rgba(15,15,15,.08); }
        .cf-card-text { display: flex; flex-direction: column; gap: 6px; padding-right: 26px; }
        .cf-card-title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--text); font-size: 19px; font-family: var(--display); font-weight: 600; }
        .cf-card-sub { font-size: 15px; line-height: 1.45; color: #6F6A60; }
        .cf-badge { font-family: var(--sans); font-size: 11px; font-weight: 700; padding: 4px 9px; border-radius: 99px; background: #0F0F0F; color: #fff; }
        .cf-tools { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
        .cf-tools span { font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 99px; background: #F4F2EC; color: #4A4A4A; }
        .cf-check { position: absolute; top: 18px; right: 18px; width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1.5px solid #DAD6CC; transform: scale(.85); transition: all .25s cubic-bezier(.34,1.56,.64,1); }
        .cf-check svg { opacity: 0; transition: opacity .2s; }
        .cf-card.sel .cf-check { background: var(--accent); border-color: var(--accent); transform: scale(1); }
        .cf-card.sel .cf-check svg { opacity: 1; }
        .cf-tile svg { width: 28px; height: 28px; }
        .cf-bars { width: 56px; height: 56px; border-radius: 16px; background: #F4F2EC; display: flex; align-items: flex-end; justify-content: center; gap: 3px; padding-bottom: 12px; box-sizing: border-box; flex-shrink: 0; transition: transform .35s cubic-bezier(.34,1.56,.64,1); }
        .cf-bars span { width: 6px; border-radius: 3px; background: #DAD6CC; transition: background .3s; }
        .cf-bars span.on { background: #0F0F0F; }
        .cf-card.sel .cf-bars span.on { background: var(--accent); }
        .cf-head-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
        .cf-toggle { display: flex; background: var(--card); border-radius: 99px; padding: 4px; }
        .cf-toggle button { border: 0; cursor: pointer; padding: 8px 16px; min-height: 36px; border-radius: 99px; font: inherit; font-weight: 700; font-size: 14px; background: transparent; color: var(--body); transition: all .2s; }
        .cf-toggle button[aria-pressed="true"] { background: #0F0F0F; color: #fff; }
        .cf-box { background: #fff; border: 1.5px solid #ECE9E2; border-radius: 20px; box-shadow: 0 1px 2px rgba(15,15,15,.04), 0 14px 34px -18px rgba(15,15,15,.18); transition: border-color .25s, box-shadow .25s; }
        .cf-box.glow { border-color: var(--accent); box-shadow: 0 0 0 4px rgba(30,136,229,.12), 0 18px 36px -18px rgba(30,136,229,.5); }
        .cf-label { font-size: 13px; font-weight: 700; color: var(--body); }
        .cf-label small { font-weight: 400; color: #6F6A60; font-size: 13px; }
        .cf-idea { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
        .cf-idea textarea { width: 100%; box-sizing: border-box; padding: 0; border: 0; background: transparent; font: inherit; font-size: 17px; line-height: 1.5; color: var(--text); resize: none; outline: none; }
        .cf-chips { display: flex; flex-wrap: wrap; gap: 8px; border-top: 1px solid var(--card); padding-top: 14px; align-items: center; }
        .cf-chips > span { font-size: 12.5px; color: #6F6A60; margin-right: 2px; }
        .cf-chip { border: 1px solid var(--border); background: var(--bg); border-radius: 99px; padding: 7px 13px; min-height: 34px; font: inherit; font-size: 13px; font-weight: 600; color: var(--body); cursor: pointer; transition: all .2s; }
        .cf-name { padding: 16px 18px; display: flex; align-items: center; gap: 14px; }
        .cf-avatar { width: 48px; height: 48px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-family: var(--display); font-size: 22px; font-weight: 700; background: var(--card); color: var(--muted); transition: all .3s; }
        .cf-avatar.on { background: var(--accent); color: #fff; }
        .cf-name-field { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
        .cf-name input { width: 100%; box-sizing: border-box; padding: 2px 0; border: 0; background: transparent; font: inherit; font-size: 22px; font-weight: 600; color: var(--text); outline: none; }
        .cf-hello { margin: 0; font-size: 16px; color: #1B6E37; font-weight: 600; display: flex; align-items: center; gap: 8px; }
        .cf-fields { padding: 18px; display: flex; flex-direction: column; gap: 14px; }
        .cf-field { display: flex; flex-direction: column; gap: 8px; }
        .cf-field input { width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 10px; border: 1.5px solid var(--border); background: var(--bg); font: inherit; font-size: 17px; color: var(--text); transition: border-color .2s, box-shadow .2s; }
        .cf-field input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 4px rgba(30,136,229,.14); }
        .cf-field input.ok { border-color: #1B7F3B; }
        .cf-field input.bad { border-color: #B3261E; }
        .cf-field input.typo { border-color: #E2B36B; }
        .cf-note { display: flex; align-items: center; gap: 8px; font-size: 14px; flex-wrap: wrap; }
        .cf-note.checking { color: #6F6A60; }
        .cf-note.ok { color: #1B7F3B; font-weight: 600; }
        .cf-note.typo { color: #8A4B00; }
        .cf-note.bad { color: #B3261E; font-weight: 600; }
        .cf-fix { border: 1px solid #E2B36B; background: #FFF6E6; border-radius: 99px; padding: 6px 12px; min-height: 32px; font: inherit; font-size: 13px; font-weight: 700; color: #8A4B00; cursor: pointer; }
        .cf-actions { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
        .cf-cta { padding: 12px 24px; min-height: 48px; border: 0; border-radius: 10px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; display: inline-flex; align-items: center; gap: 10px; background: var(--accent); color: #fff; transition: transform .2s var(--ease-out), box-shadow .2s, background .25s, color .25s; text-decoration: none; }
        .cf-cta:disabled { background: #E9E6DF; color: var(--muted); cursor: not-allowed; }
        .cf-cta.dark { background: #0F0F0F; }
        .cf-skip { padding: 14px 10px; min-height: 50px; border: 0; background: none; color: #6F6A60; font: inherit; font-size: 15px; cursor: pointer; text-decoration: underline; }
        .cf-hint { font-size: 13px; color: #6F6A60; }
        .cf-hint kbd { font-family: inherit; font-weight: 700; padding: 3px 8px; border-radius: 6px; background: #fff; border: 1px solid var(--border); color: var(--text); }
        .cf-err { margin: 0; font-size: 14px; color: #B3261E; font-weight: 600; }
        .cf-done-badge { width: 60px; height: 60px; border-radius: 50%; background: var(--accent); display: flex; align-items: center; justify-content: center; }
        .cf-done-badge path { stroke-dasharray: 40; stroke-dashoffset: 40; animation: cf-draw .5s .35s ease-out forwards; }
        .cf-summary { margin: 0; width: 100%; max-width: 520px; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 6px 20px; box-sizing: border-box; }
        .cf-summary div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--card); font-size: 15px; }
        .cf-summary div:last-child { border-bottom: 0; }
        .cf-summary dt { color: #6F6A60; }
        .cf-summary dd { margin: 0; color: var(--text); font-weight: 600; text-align: right; }
        .cf-trap { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
        .cf-optional { font-size: 12.5px; color: #A9A59C; }
        .cf-hours { display: flex; gap: 12px; align-items: center; padding: 14px 16px; margin-bottom: 10px; border-radius: 16px; background: #1A1A1A; border: 1px solid #2C2C2C; }
        .cf-hours strong { display: block; color: #fff; font-size: 15px; }
        .cf-hours small { display: block; color: #A9A59C; font-size: 13px; margin-top: 2px; line-height: 1.45; }
        .cf-reach .cf-hours + span { margin-top: 4px; }
        .cf-received { display: flex; align-items: center; gap: 14px; padding: 12px 18px 12px 12px; border-radius: 16px; background: #fff; border: 1.5px solid #ECE9E2; box-shadow: 0 1px 2px rgba(15,15,15,.04), 0 10px 24px -18px rgba(15,15,15,.25); }
        .cf-received-icon { width: 42px; height: 42px; border-radius: 12px; background: #E3EFFC; color: #1565C0; box-shadow: inset 0 0 0 1px rgba(21,101,192,.14); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .cf-received > span:last-child { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
        .cf-received strong { font-size: 15px; color: var(--text); }
        .cf-received span span { font-size: 14px; color: #6F6A60; overflow-wrap: anywhere; }
        .cf-sub { margin: -6px 0 0; font-size: 15px; color: var(--body); }
        .cf-zone { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 14px; color: var(--body); }
        .cf-zone > span { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .cf-zone strong { color: var(--text); }
        .cf-zone-btn { border: 1px solid var(--border); background: #fff; border-radius: 99px; padding: 8px 14px; min-height: 36px; font: inherit; font-size: 13px; font-weight: 700; color: var(--body); cursor: pointer; }
        .cf-zone-select { min-height: 40px; padding: 0 12px; border-radius: 10px; border: 1.5px solid var(--accent); background: #fff; font: inherit; font-size: 14px; color: var(--text); }
        .cf-book { display: flex; gap: 20px; align-items: flex-start; flex-wrap: wrap; }
        .cf-cal { flex: 1 1 340px; max-width: 460px; background: #fff; border: 1.5px solid #ECE9E2; border-radius: 20px; padding: 16px 18px; box-sizing: border-box; display: flex; flex-direction: column; gap: 4px; }
        .cf-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
        .cf-cal-head strong { font-family: var(--display); font-size: 19px; font-weight: 600; color: var(--text); }
        .cf-arrow { width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--border); background: #fff; color: var(--text); display: flex; align-items: center; justify-content: center; cursor: pointer; }
        .cf-arrow:disabled { opacity: .35; cursor: not-allowed; }
        .cf-week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
        .cf-weekdays { text-align: center; font-size: 11.5px; font-weight: 700; color: #6F6A60; padding: 4px 0; }
        .cf-date { height: 42px; border: 0; border-radius: 50%; background: transparent; font: inherit; font-size: 15px; color: #B5B0A6; cursor: not-allowed; }
        .cf-date.open { background: #E3EFFC; color: #1565C0; font-weight: 700; cursor: pointer; transition: background .2s, color .2s, transform .2s var(--ease-out); }
        .cf-date.sel { background: var(--accent); color: #fff; }
        .cf-legend { display: flex; gap: 16px; font-size: 12.5px; color: #6F6A60; padding-top: 8px; }
        .cf-legend span { display: flex; align-items: center; gap: 6px; }
        .cf-legend i { width: 10px; height: 10px; border-radius: 50%; }
        .cf-legend i.open { background: #E3EFFC; box-shadow: inset 0 0 0 1px var(--accent); }
        .cf-legend i.sel { background: var(--accent); }
        .cf-times { flex: 1 1 240px; display: flex; flex-direction: column; gap: 10px; }
        .cf-times > strong { font-size: 16px; color: var(--text); }
        .cf-slots { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .cf-slot { min-height: 46px; border: 1.5px solid var(--border); background: #fff; border-radius: 10px; font: inherit; font-size: 15px; font-weight: 600; color: var(--text); cursor: pointer; transition: border-color .2s, background .2s, color .2s; }
        .cf-slot.sel { border-color: var(--accent); background: var(--accent); color: #fff; }
        .cf-slot:disabled { background: var(--card); color: var(--muted); text-decoration: line-through; cursor: not-allowed; border-color: var(--card); }
        .cf-bookbar { display: flex; align-items: center; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap; padding: 14px 18px; border-radius: 16px; background: #fff; border: 1.5px solid #ECE9E2; transition: border-color .25s, box-shadow .25s; }
        .cf-bookbar.on { border-color: var(--accent); box-shadow: 0 0 0 4px rgba(30,136,229,.1); }
        .cf-bookbar > div:first-child { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .cf-bookbar strong { font-size: 17px; color: var(--text); }
        .cf-bookbar span { font-size: 13.5px; color: #6F6A60; }
        .cf-ghost { padding: 12px 20px; min-height: 48px; border: 1px solid var(--border); border-radius: 10px; background: #fff; font: inherit; font-weight: 700; font-size: 15px; color: var(--text); cursor: pointer; }
        .cf-callcard { display: flex; gap: 20px; align-items: center; padding: 20px 24px; border-radius: 18px; background: #fff; border: 1.5px solid #ECE9E2; box-shadow: 0 14px 34px -18px rgba(15,15,15,.18); max-width: 560px; width: 100%; box-sizing: border-box; }
        .cf-callcal { width: 64px; flex-shrink: 0; border-radius: 12px; overflow: hidden; border: 1px solid var(--border); text-align: center; }
        .cf-callcal span { display: block; background: var(--accent); color: #fff; font-size: 12px; font-weight: 700; padding: 4px 0; }
        .cf-callcal strong { display: block; font-family: var(--display); font-size: 26px; font-weight: 700; color: var(--text); padding: 4px 0; }
        .cf-callcard > div:last-child { display: flex; flex-direction: column; gap: 3px; }
        .cf-callcard > div:last-child strong { font-size: 18px; color: var(--text); }
        .cf-callcard > div:last-child span { font-size: 14px; color: #6F6A60; }
        .cf-callcard em { font-style: normal; font-size: 13px; font-weight: 700; color: #8A4B00; }
        .cf-next { display: flex; flex-direction: column; gap: 8px; max-width: 560px; }
        .cf-next ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: 15px; color: var(--body); }
        @keyframes cf-in-fwd { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }
        @keyframes cf-in-back { from { opacity: 0; transform: translateY(-28px); } to { opacity: 1; transform: none; } }
        @keyframes cf-pop { 0% { transform: scale(.4); opacity: 0; } 60% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); } }
        @keyframes cf-pulse { 0% { box-shadow: 0 0 0 0 rgba(30,136,229,.6); } 100% { box-shadow: 0 0 0 12px rgba(30,136,229,0); } }
        @keyframes cf-spin { to { transform: rotate(360deg); } }
        @keyframes cf-draw { to { stroke-dashoffset: 0; } }
        .cf-in-fwd > * { animation: cf-in-fwd .55s var(--ease-out) both; }
        .cf-in-back > * { animation: cf-in-back .55s var(--ease-out) both; }
        .cf-in-fwd > *:nth-child(2), .cf-in-back > *:nth-child(2) { animation-delay: .06s; }
        .cf-in-fwd > *:nth-child(3), .cf-in-back > *:nth-child(3) { animation-delay: .12s; }
        .cf-in-fwd > *:nth-child(n+4), .cf-in-back > *:nth-child(n+4) { animation-delay: .18s; }
        .cf-pop { animation: cf-pop .6s var(--ease-out) both; }
        .cf-spin { animation: cf-spin .8s linear infinite; }
        @media (hover: hover) {
          .cf-card:hover { transform: translateY(-3px); box-shadow: 0 2px 4px rgba(15,15,15,.04), 0 22px 40px -18px rgba(15,15,15,.22); }
          .cf-card:hover .cf-tile, .cf-card:hover .cf-bars { transform: rotate(-6deg) scale(1.08); }
          .cf-cta:not(:disabled):hover { transform: translateY(-2px); box-shadow: 0 12px 24px -10px rgba(30,136,229,.7); }
          .cf-chip:hover { border-color: var(--accent); color: var(--accent-deep); }
          .cf-date.open:not(.sel):hover { background: #CFE3FA; }
          .cf-slot:not(:disabled):not(.sel):hover { border-color: var(--accent); color: var(--accent-deep); }
          .cf-zone-btn:hover, .cf-ghost:hover, .cf-arrow:not(:disabled):hover { border-color: var(--accent); }
        }
        .cf-shell button:focus-visible, .cf-shell a:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
        @media (max-width: 960px) {
          .cf-shell { min-height: 0; }
          .cf-aside { flex-basis: 100%; min-width: 0; padding: 22px 20px; gap: 0; }
          .cf-aside h1 { font-size: 26px; margin-top: 8px; }
          .cf-aside .cf-lede { font-size: 14px; margin-top: 6px; }
          .cf-steps, .cf-reach { display: none; }
          .cf-main { padding: 18px 16px 28px; }
          .cf-stage { padding-top: 16px; }
          .cf-q h2 { font-size: 24px; }
        }
        @media (max-width: 700px) {
          .cf-bento, .cf-bento.two { grid-template-columns: 1fr; }
          .cf-card.wide, .cf-card.full { grid-column: auto; }
          .cf-card.col { flex-direction: row; align-items: center; }
          .cf-card { padding: 14px 16px; align-items: center; }
          .cf-card.col, .cf-card.wide { min-height: 0; }
          .cf-card-title { font-size: 17px; }
          .cf-card-sub { font-size: 14px; }
          .cf-tile, .cf-bars { width: 40px; height: 40px; }
          .cf-tools { display: none; }
          .cf-name input { font-size: 20px; }
          .cf-actions .cf-cta { flex: 1; justify-content: center; }
          .cf-cal { max-width: none; padding: 12px; }
          .cf-date { height: 40px; }
          .cf-bookbar .cf-actions { width: 100%; flex-direction: column-reverse; align-items: stretch; }
          .cf-callcard { padding: 16px; gap: 14px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .cf-shell *, .cf-shell *::before { animation: none !important; transition: none !important; }
          .cf-done-badge path { stroke-dashoffset: 0; }
        }
      `}</style>
      <section style={{ padding: 0 }}>
        <div>
          <div className="cf-shell" ref={shellRef}>
            <aside className="cf-aside">
              <div>
                <span className="tag">Get in Touch</span>
                <h1>Tell us what you want to build.</h1>
                <p className="cf-lede">Five quick questions, then pick a call time if you like. We reply within one business day with a scope, a timeline and a price.</p>
              </div>
              <ol className="cf-steps" aria-label="Your progress">
                {STEP_LABELS.map((label, i) => {
                  const n = i + 1;
                  const done = n < step;
                  const cur = n === step;
                  const state = done ? 'done' : cur ? 'cur' : '';
                  return (
                    <li key={label} aria-current={cur ? 'step' : undefined}>
                      <span className="cf-rail">
                        <span className={`cf-dot ${state}`}>{done ? <Tick className="cf-pop" /> : n}</span>
                        {n < STEPS && <span className={`cf-line ${done ? 'done' : ''}`} />}
                      </span>
                      <span className="cf-step-text">
                        <span className={`cf-step-label ${state}`}>{label}</span>
                        {done && answers[i] && <span className="cf-answer cf-pop">{answers[i]}</span>}
                        {n === 6 && !done && <span className="cf-optional">Optional</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <div className="cf-reach">
                {isGlobal && (
                  <div className="cf-hours">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7FB8F0" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                    <span><strong>Calls on Google Meet</strong><small>US mornings, UK afternoons. Our team is in Hyderabad, India.</small></span>
                  </div>
                )}
                <span>Rather talk now?</span>
                <a className="cf-wa" href="https://wa.me/917569954054" target="_blank" rel="noopener noreferrer">
                  <span className="cf-wa-logo" aria-hidden="true">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M12 2.6a9.4 9.4 0 0 0-8.1 14.2L2.6 21.4l4.7-1.2A9.4 9.4 0 1 0 12 2.6z" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" /><path d="M9.1 7.6c.2-.4.5-.4.8-.4h.6c.2 0 .4.1.5.4l.8 1.8c.1.2 0 .5-.1.6l-.6.7c-.1.1-.1.3 0 .5.6 1 1.4 1.8 2.4 2.4.2.1.4.1.5 0l.7-.6c.2-.2.4-.2.6-.1l1.8.8c.3.1.4.3.4.5v.6c0 .3-.1.6-.4.8-.6.5-1.5.7-2.3.5-2.8-.8-5-3-5.8-5.8-.2-.8 0-1.6.5-2.3z" fill="#fff" /></svg>
                  </span>
                  <span><strong>Chat on WhatsApp</strong><small>+91 75699 54054</small></span>
                </a>
                <a href="mailto:contact@elevaitelabs.in">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7FB8F0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3.5 6.5L12 13l8.5-6.5" /></svg>
                  contact@elevaitelabs.in
                </a>
              </div>
            </aside>

            <div className="cf-main">
              <div className="cf-top">
                {step > 1 && step < 6 && (
                  <button type="button" className="cf-back" onClick={() => go(step - 1)} aria-label="Previous question">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F0F0F" strokeWidth="2" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                  </button>
                )}
                <div className="cf-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Form progress"><div style={{ width: `${progress}%` }} /></div>
                <span className="cf-count">{step === DONE ? 'Done' : `${step} of ${STEPS}`}</span>
              </div>

              <form
                id="contact-form"
                className="cf-stage"
                noValidate
                onFocus={startTracking}
                onPointerDown={startTracking}
                onSubmit={(e) => e.preventDefault()}
              >
                {/* Honeypot. Hidden from people, filled in by bots. */}
                <input ref={trapRef} className="cf-trap" type="text" name="cf_extra" tabIndex={-1} autoComplete="off" aria-hidden="true" />

                {step === 1 && (
                  <section key="s1" className={`cf-q ${anim}`}>
                    {linkError && <p className="cf-err" role="alert">{linkError}</p>}
                    <p className="cf-kicker">QUESTION 1</p>
                    <h2 ref={focusRef} tabIndex={-1}>What do you want to build?</h2>
                    <div className="cf-bento">
                      {SERVICES.map((s) => {
                        const sel = service === s.title;
                        const shape = s.wide ? 'wide' : s.full ? 'full' : 'col';
                        return (
                          <button key={s.title} type="button" className={`cf-card ${shape} ${sel ? 'sel' : ''}`} aria-pressed={sel} onClick={() => pickThen(setService, s.title)}>
                            <span className={`cf-tile t-${s.tone}`}><Icon name={s.icon} /></span>
                            <span className="cf-card-text">
                              <span className="cf-card-title">{s.title}{s.wide && <span className="cf-badge">Most asked</span>}</span>
                              <span className="cf-card-sub">{s.sub}</span>
                              {s.wide && (
                                <span className="cf-tools"><span>CRM</span><span>WhatsApp</span><span>Sheets</span><span>Email</span><span>n8n</span></span>
                              )}
                            </span>
                            <span className="cf-check"><Tick /></span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {step === 2 && (
                  <section key="s2" className={`cf-q ${anim}`}>
                    <p className="cf-kicker">QUESTION 2</p>
                    <div className="cf-head-row">
                      <h2 ref={focusRef} tabIndex={-1}>Roughly what budget?</h2>
                      <div className="cf-toggle" role="group" aria-label="Currency">
                        {['INR', 'USD'].map((c) => (
                          <button key={c} type="button" aria-pressed={currency === c} onClick={() => { setCurrency(c); setBudget(''); }}>
                            {c === 'INR' ? '₹ INR' : '$ USD'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="cf-bento two">
                      {BUDGETS[currency].map((b, i) => {
                        const sel = budget === b;
                        const level = i < 4 ? i + 1 : 0;
                        return (
                          <button key={b} type="button" className={`cf-card ${i === 4 ? 'full' : ''} ${sel ? 'sel' : ''}`} style={{ alignItems: 'center' }} aria-pressed={sel} onClick={() => pickThen(setBudget, b)}>
                            <span className="cf-bars" aria-hidden="true">
                              {[8, 13, 18, 24].map((h, k) => <span key={h} className={k < level ? 'on' : ''} style={{ height: h }} />)}
                            </span>
                            <span className="cf-card-text" style={{ gap: 3 }}>
                              <span className="cf-card-title">{b}</span>
                              <span className="cf-card-sub">{BUDGET_SUBS[i]}</span>
                            </span>
                            <span className="cf-check"><Tick /></span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {step === 3 && (
                  <section key="s3" className={`cf-q ${anim}`}>
                    <p className="cf-kicker">QUESTION 3</p>
                    <h2>In a line or two, what should it do?</h2>
                    <div className="cf-box cf-idea">
                      <label className="cf-label" htmlFor="cf-message">Your idea</label>
                      <textarea
                        id="cf-message"
                        name="message"
                        ref={focusRef}
                        rows={3}
                        maxLength={5000}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="e.g. Reply to every WhatsApp enquiry in 2 minutes and book a site visit"
                      />
                      <div className="cf-chips">
                        <span>Ideas:</span>
                        {IDEAS.map((t) => (
                          <button key={t} type="button" className="cf-chip" onClick={() => setMessage((m) => (m.trim() ? `${m.trim()}. ${t}` : t))}>+ {t}</button>
                        ))}
                      </div>
                    </div>
                    <div className="cf-actions">
                      <button type="button" className="cf-cta" onClick={() => go(4)}>Continue <Arrow /></button>
                      <button type="button" className="cf-skip" onClick={() => { setMessage(''); go(4); }}>Skip, I'll explain on the call</button>
                    </div>
                  </section>
                )}

                {step === 4 && (
                  <section key="s4" className={`cf-q ${anim}`}>
                    <p className="cf-kicker">QUESTION 4</p>
                    <h2>Nice. What should we call you?</h2>
                    <div className={`cf-box cf-name ${name.trim() ? 'glow' : ''}`}>
                      <span className={`cf-avatar ${name.trim() ? 'on' : ''}`} aria-hidden="true">
                        {name.trim() ? <span className="cf-pop">{initials}</span> : (
                          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8.5" r="4" fill="currentColor" fillOpacity=".2" /><path d="M4.5 20.5c1.2-3.8 4.2-5.5 7.5-5.5s6.3 1.7 7.5 5.5" /></svg>
                        )}
                      </span>
                      <span className="cf-name-field">
                        <label className="cf-label" htmlFor="cf-name">Your name</label>
                        <input
                          id="cf-name"
                          name="from_name"
                          ref={focusRef}
                          type="text"
                          autoComplete="name"
                          maxLength={191}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (name.trim()) go(5); } }}
                          placeholder="First and last name"
                        />
                      </span>
                    </div>
                    {name.trim() && (
                      <p className="cf-hello cf-pop"><Tick size={18} color="#1B6E37" />Nice to meet you, {firstName}. Just one more step.</p>
                    )}
                    <div className="cf-actions">
                      <button type="button" className="cf-cta" disabled={!name.trim()} onClick={() => go(5)}>Continue <Arrow /></button>
                      <span className="cf-hint">or press <kbd>Enter</kbd></span>
                    </div>
                  </section>
                )}

                {step === 5 && (
                  <section key="s5" className={`cf-q ${anim}`}>
                    <p className="cf-kicker">LAST STEP</p>
                    <h2>Where should we send the plan, {firstName}?</h2>
                    <div className="cf-box cf-fields">
                      <div className="cf-field">
                        <label className="cf-label" htmlFor="cf-email">Email</label>
                        <input
                          id="cf-email"
                          name="from_email"
                          ref={focusRef}
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          maxLength={191}
                          className={['ok', 'bad', 'typo'].includes(emailState) ? emailState : ''}
                          value={email}
                          aria-invalid={emailState === 'bad'}
                          aria-describedby="cf-email-note"
                          onChange={(e) => { setEmail(e.target.value); setEmailState('idle'); }}
                          onBlur={() => { if (email.trim() && emailState === 'idle') checkEmail(); }}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
                          placeholder="you@gmail.com"
                        />
                        <div id="cf-email-note" aria-live="polite">
                          {emailState === 'checking' && <span className="cf-note checking"><Spinner color="#1E88E5" />Checking this address can receive mail…</span>}
                          {emailState === 'ok' && <span className="cf-note ok cf-pop"><Tick size={16} color="#1B7F3B" />Looks good. This address can receive mail.</span>}
                          {emailState === 'typo' && (
                            <span className="cf-note typo">Did you mean <strong>{suggestion}</strong>?
                              <button type="button" className="cf-fix" onClick={useSuggestion}>Yes, fix it</button>
                            </span>
                          )}
                          {emailState === 'bad' && <span className="cf-note bad" role="alert">{emailError}</span>}
                        </div>
                      </div>
                      <div className="cf-field">
                        <label className="cf-label" htmlFor="cf-phone">Phone or WhatsApp <small>(optional, for a faster reply)</small></label>
                        <input
                          id="cf-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          maxLength={64}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
                          placeholder={isGlobal ? '+1 415 555 0100' : '+91 98765 43210'}
                        />
                      </div>
                    </div>
                    {sendError && <p className="cf-err" role="alert">{sendError}</p>}
                    <div className="cf-actions">
                      <button type="button" id="cf-submit" className="cf-cta" onClick={submit} disabled={status === 'sending'}>
                        {status === 'sending' ? <><Spinner />Sending…</> : <>Send my enquiry <Arrow /></>}
                      </button>
                      <span className="cf-hint">No spam. One reply from a real person.</span>
                    </div>
                  </section>
                )}

                {step === 6 && (
                  <section key="s6" className={`cf-q ${anim}`}>
                    <div className="cf-received">
                      <span className="cf-received-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.5V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h8" fill="currentColor" fillOpacity=".12" /><path d="M3.5 6.5L12 12.5l8.5-6" /><path d="M15.5 18l2 2 4-4.5" /></svg>
                      </span>
                      <span>
                        <strong>{returning ? 'Welcome back' : 'Enquiry received'}</strong>
                        <span>{returning
                          ? <>Your enquiry is with us{email.trim() ? <>, and we reply to {email.trim()}</> : null}. Pick a time below.</>
                          : <>Sent to {email.trim()}. We'll reply by email, whether you book a call or not.</>}</span>
                      </span>
                    </div>
                    <p className="cf-kicker">OPTIONAL</p>
                    <h2 ref={focusRef} tabIndex={-1}>Want to talk it through, {firstName}? Pick a time.</h2>
                    <p className="cf-sub">A 30-minute call on Google Meet. We'll email you the link.</p>

                    <div className="cf-zone">
                      <span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1565C0" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></svg>
                        {inIndia ? <>All times in <strong>India time (IST)</strong></> : <>Times shown in your time zone: <strong>{zoneCity(zone)}</strong></>}
                      </span>
                      {zonePicker ? (
                        <select className="cf-zone-select" aria-label="Time zone" value={zone} onChange={(e) => changeZone(e.target.value)}>
                          {!ZONE_CHOICES.some(([z]) => z === zone) && <option value={zone}>{zoneCity(zone)}</option>}
                          {ZONE_CHOICES.map(([z, label]) => <option key={z} value={z}>{label}</option>)}
                        </select>
                      ) : (
                        <button type="button" className="cf-zone-btn" onClick={() => setZonePicker(true)}>Change time zone</button>
                      )}
                    </div>

                    {openDays.length === 0 ? (
                      <p className="cf-sub">No call times are open right now. Skip this step and we'll email you to arrange one.</p>
                    ) : (
                      <div className="cf-book">
                        <div className="cf-cal">
                          <div className="cf-cal-head">
                            <button type="button" className="cf-arrow" aria-label="Previous month" disabled={shownMonth <= firstMonth} onClick={() => setMonth(shiftMonth(shownMonth, -1))}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                            </button>
                            <strong aria-live="polite">{shownMonth ? monthTitle(shownMonth) : ''}</strong>
                            <button type="button" className="cf-arrow" aria-label="Next month" disabled={shownMonth >= lastMonth} onClick={() => setMonth(shiftMonth(shownMonth, 1))}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
                            </button>
                          </div>
                          <div className="cf-week cf-weekdays" aria-hidden="true">
                            {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
                          </div>
                          {shownMonth && monthGrid(shownMonth).map((week, w) => (
                            <div className="cf-week" key={w}>
                              {week.map((cell, c) => {
                                if (!cell) return <span key={c} />;
                                const open = openDays.includes(cell.key);
                                const sel = cell.key === activeDay;
                                return (
                                  <button
                                    key={cell.key}
                                    type="button"
                                    className={`cf-date ${open ? 'open' : ''} ${sel ? 'sel' : ''}`}
                                    disabled={!open}
                                    aria-pressed={sel}
                                    aria-label={open ? `${cell.key}, times available` : `${cell.key}, no times`}
                                    onClick={() => pickDay(cell.key)}
                                  >
                                    {cell.day}
                                  </button>
                                );
                              })}
                            </div>
                          ))}
                          <div className="cf-legend" aria-hidden="true">
                            <span><i className="open" />Available</span>
                            <span><i className="sel" />Selected</span>
                          </div>
                        </div>

                        <div className="cf-times">
                          <strong>{daySlots[0] ? longDate(daySlots[0], zone) : ''}</strong>
                          <div className="cf-slots" role="group" aria-label="Call times">
                            {daySlots.map((t) => {
                              const isTaken = taken.has(t);
                              const sel = t === chosenSlot;
                              return (
                                <button
                                  key={t}
                                  type="button"
                                  className={`cf-slot ${sel ? 'sel' : ''}`}
                                  disabled={isTaken}
                                  aria-pressed={sel}
                                  aria-label={isTaken ? `${timeLabel(t, zone)}, already taken` : timeLabel(t, zone)}
                                  onClick={() => { setSelSlot(t); setBookError(''); }}
                                >
                                  {timeLabel(t, zone)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {bookError && <p className="cf-err" role="alert">{bookError}</p>}
                    <div className={`cf-bookbar ${chosenSlot ? 'on' : ''}`}>
                      <div>
                        {chosenSlot ? (
                          <>
                            <strong>{shortDate(chosenSlot, zone)}, {rangeLabel(chosenSlot, zone)}</strong>
                            <span>
                              {!inIndia && <>That's {timeLabel(chosenSlot, 'Asia/Kolkata')} in Hyderabad. </>}
                              {isGlobal ? 'Google Meet link sent by email.' : phone.trim() ? "We'll confirm on email and WhatsApp." : "We'll confirm by email."}
                            </span>
                          </>
                        ) : (
                          <>
                            <strong>Pick a day, then a time</strong>
                            <span>Or skip this step. Your enquiry is already with us.</span>
                          </>
                        )}
                      </div>
                      <div className="cf-actions">
                        <button type="button" className="cf-skip" onClick={skipCall}>Skip, just email me</button>
                        <button type="button" className="cf-cta" disabled={!chosenSlot || bookStatus === 'sending'} onClick={requestCall}>
                          {bookStatus === 'sending' ? <><Spinner />Saving…</> : <>Request this time <Arrow /></>}
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {step === DONE && booked && (
                  <section key="s7b" className="cf-q cf-in-fwd" style={{ alignItems: 'flex-start' }}>
                    <div className="cf-done-badge cf-pop">
                      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </div>
                    <h2 ref={focusRef} tabIndex={-1}>Call requested, {firstName}.</h2>
                    <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, maxWidth: 560 }}>
                      {mailSent
                        ? <>We've emailed a copy to <strong style={{ color: 'var(--text)' }}>{email.trim()}</strong>. </>
                        : <>Your request is safely with us. </>}
                      A real person from our team confirms your slot and sends the Google Meet link, usually within a few hours.
                    </p>
                    <div className="cf-callcard">
                      <div className="cf-callcal" aria-hidden="true">
                        <span>{new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: zone }).format(booked).toUpperCase()}</span>
                        <strong>{new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: zone }).format(booked)}</strong>
                      </div>
                      <div>
                        <strong>{new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: zone }).format(booked)}, {rangeLabel(booked, zone)}</strong>
                        <span>30 minutes on Google Meet{!inIndia && <> · {timeLabel(booked, 'Asia/Kolkata')} in Hyderabad</>}</span>
                        <em>Awaiting confirmation</em>
                      </div>
                    </div>
                    <div className="cf-next">
                      <p className="cf-kicker">WHAT HAPPENS NEXT</p>
                      <ol>
                        <li>We read your enquiry and confirm the time.</li>
                        <li>You get a calendar invite with the Google Meet link.</li>
                        <li>On the call: your goals, a rough scope, and a fixed price after.</li>
                      </ol>
                    </div>
                    <div className="cf-actions">
                      <button type="button" className="cf-ghost" onClick={() => { loadTaken(); go(6); }}>Pick a different time</button>
                      <a href="/" className="link-arrow">Back to homepage <span className="arrow">→</span></a>
                    </div>
                  </section>
                )}

                {step === DONE && !booked && (
                  <section key="s7" className="cf-q cf-in-fwd" style={{ alignItems: 'flex-start' }}>
                    <div className="cf-done-badge cf-pop">
                      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </div>
                    <h2 ref={focusRef} tabIndex={-1}>Enquiry ready, {firstName}.</h2>
                    <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, maxWidth: 520 }}>
                      {mailSent
                        ? <>We've emailed a copy to <strong style={{ color: 'var(--text)' }}>{email.trim()}</strong>. </>
                        : <>Your enquiry is safely with us. </>}
                      A real person from our team replies within one business day, usually faster.
                    </p>
                    <dl className="cf-summary">
                      <div><dt>Building</dt><dd>{service || 'Not chosen'}</dd></div>
                      <div><dt>Budget</dt><dd>{budget || 'Not chosen'}</dd></div>
                      <div><dt>Phone</dt><dd>{phone.trim() || 'Email only'}</dd></div>
                    </dl>
                    <div className="cf-actions">
                      <a className="cf-cta dark" href="https://wa.me/917569954054" target="_blank" rel="noopener noreferrer">Can't wait? Message us on WhatsApp</a>
                      <a href="/" className="link-arrow">Back to homepage <span className="arrow">→</span></a>
                    </div>
                  </section>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Contact;
