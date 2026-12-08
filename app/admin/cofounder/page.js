'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Mic,
  Send,
  Square,
  Volume2,
  VolumeX,
  Headphones,
  Sparkles,
  ClipboardCheck,
  IndianRupee,
  Tag,
  TrendingUp,
  Package,
  AlertTriangle,
  Star,
  Box,
} from 'lucide-react';
import ProposalCard from './ProposalCard';

// Same tokens as AdminShell
const INK = '#24052F';
const INK_SOFT = '#7A6685';
const PURPLE = '#4B087A';
const GOLD = '#F7B900';
const WASH = '#F3E6F8';
const LINE = '#D9B4E8';
const PAPER = '#FFF5E8';
const MAGENTA = '#C21E8D'; // orb accent
const BAD = '#C8103A';
const GOOD = '#1B7F4B';

// Where a product page lives on your storefront. Change if your route differs.
const productPath = (slug) => `/product/${slug}`;

const LANGS = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'ml-IN', label: 'മലയാളം' },
  { code: 'ta-IN', label: 'தமிழ்' },
];

const SUGGESTIONS = [
  'Do a founder review: last 7 days vs the 7 before. What is working, what is broken?',
  'Which of my products is priced too low?',
  'Which sizes are about to sell out?',
  'Is COD hurting us? Check returns and cancellations.',
];

const ICONS = {
  money: IndianRupee,
  tag: Tag,
  trend: TrendingUp,
  stock: Package,
  alert: AlertTriangle,
  star: Star,
  box: Box,
};
const toneColor = (t) => (t === 'bad' ? BAD : t === 'good' ? GOOD : PURPLE);

// ---------- speech helpers ----------
function cleanForSpeech(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/₹\s?([\d,.]+)/g, '$1 rupees')
    .replace(/[*_`#>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Chrome cuts off long utterances, so speak in sentence-sized chunks.
function chunkText(text, max = 180) {
  const sentences = text.match(/[^.!?।]+[.!?।]*\s*/g) || [text];
  const out = [];
  let cur = '';
  for (const s of sentences) {
    if ((cur + s).length > max && cur) {
      out.push(cur);
      cur = s;
    } else cur += s;
  }
  if (cur) out.push(cur);
  return out;
}

// ---------- small components ----------
function Chip({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
      style={{
        borderRadius: 999,
        border: `1px solid ${active ? PURPLE : LINE}`,
        background: active ? PURPLE : PAPER,
        color: active ? PAPER : INK_SOFT,
      }}
    >
      <Icon size={14} /> {label}
    </button>
  );
}

// The talking orb. state: idle | listening | thinking | speaking
function Orb({ state, onClick }) {
  const live = state !== 'idle';
  const bars = [0.5, 0.9, 0.65, 1, 0.55];
  const Bars = ({ flip }) => (
    <div className="flex items-center gap-[5px]" style={{ height: 44 }} aria-hidden="true">
      {(flip ? [...bars].reverse() : bars).map((h, i) => (
        <span
          key={i}
          className={state === 'speaking' || state === 'listening' ? 'cf-bar' : ''}
          style={{
            width: 4,
            height: 44 * h,
            borderRadius: 4,
            background: MAGENTA,
            opacity: live ? 0.9 : 0.35,
            transform: live ? undefined : 'scaleY(0.3)',
            animationDelay: `${i * 0.12}s`,
          }}
        />
      ))}
    </div>
  );

  return (
    <div className="cf-orb flex items-center justify-center gap-4">
      <Bars />
      <button
        type="button"
        onClick={onClick}
        aria-label="Tap to talk"
        className="relative grid place-items-center"
        style={{ width: 112, height: 112, borderRadius: '50%' }}
      >
        {live && (
          <>
            <span className="cf-ring" style={{ borderColor: MAGENTA }} />
            <span className="cf-ring" style={{ borderColor: PURPLE, animationDelay: '0.8s' }} />
          </>
        )}
        <span
          className={state === 'thinking' ? 'cf-spin' : ''}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            padding: 4,
            background: `conic-gradient(from 0deg, ${PURPLE}, ${MAGENTA}, ${GOLD}, ${MAGENTA}, ${PURPLE})`,
            WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))',
          }}
        />
        <span
          className="grid place-items-center"
          style={{
            width: 92,
            height: 92,
            borderRadius: '50%',
            background: `radial-gradient(circle at 35% 30%, #fff, ${WASH})`,
            color: PURPLE,
          }}
        >
          <Sparkles size={34} />
        </span>
      </button>
      <Bars flip />
    </div>
  );
}

function InsightCard({ card, index, active, onPick }) {
  const Icon = ICONS[card.icon] || TrendingUp;
  const color = toneColor(card.tone);
  return (
    <button
      type="button"
      onClick={onPick}
      className="cf-up w-full flex items-center gap-3 px-3 py-2.5 text-left"
      style={{
        animationDelay: `${0.3 + index * 0.55}s`,
        borderRadius: 12,
        background: '#fff',
        border: `1px solid ${active ? color : LINE}`,
        boxShadow: active ? `0 0 0 2px ${color}22` : 'none',
      }}
    >
      <span
        className="grid place-items-center shrink-0"
        style={{ width: 34, height: 34, borderRadius: 8, background: WASH, color }}
      >
        <Icon size={17} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium" style={{ color: INK }}>
          {card.headline}
        </span>
        {card.caption && (
          <span className="block text-xs" style={{ color: INK_SOFT }}>
            {card.caption}
          </span>
        )}
      </span>
      <span className="text-base font-semibold shrink-0" style={{ color }}>
        {card.value}
      </span>
    </button>
  );
}

// Right-hand stage: the big picture for the selected insight.
function Stage({ card }) {
  if (!card) {
    return (
      <div className="h-full grid place-items-center text-center px-8">
        <div>
          <Sparkles size={26} style={{ color: LINE, margin: '0 auto 10px' }} />
          <p className="text-sm" style={{ color: INK_SOFT }}>
            Ask your cofounder something. What it finds shows up here.
          </p>
        </div>
      </div>
    );
  }

  const color = toneColor(card.tone);

  if (card.product) {
    return (
      <div key={card.id} className="cf-fade relative h-full flex flex-col">
        <div
          className="flex items-center gap-1.5 px-3 py-2"
          style={{ borderBottom: `1px solid ${LINE}`, background: WASH }}
        >
          {['#E8A0A0', '#F2D58A', '#A8D5A2'].map((c) => (
            <span key={c} style={{ width: 9, height: 9, borderRadius: '50%', background: c }} />
          ))}
          <span className="ml-2 text-[11px] truncate" style={{ color: INK_SOFT }}>
            {productPath(card.product)}
          </span>
        </div>
        <iframe
          src={productPath(card.product)}
          title="Storefront preview"
          className="flex-1 w-full bg-white"
          style={{ border: 0 }}
        />
        <div
          className="cf-up absolute left-4 bottom-4 px-4 py-3"
          style={{
            animationDelay: '0.4s',
            borderRadius: 12,
            background: '#fff',
            border: `1px solid ${color}`,
            boxShadow: '0 8px 24px rgba(36,5,47,0.18)',
            maxWidth: 'min(260px, calc(100% - 2rem))',
          }}
        >
          <div className="text-xs" style={{ color: INK_SOFT }}>
            {card.headline}
          </div>
          <div className="text-2xl font-semibold" style={{ color }}>
            {card.value}
          </div>
          {card.caption && (
            <div className="text-xs mt-0.5" style={{ color: INK_SOFT }}>
              {card.caption}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div key={card.id} className="cf-fade h-full grid place-items-center text-center px-6">
      <div>
        <div className="text-xs mb-3" style={{ color: INK_SOFT }}>
          {card.headline}
        </div>
        <div
          className="font-semibold leading-none"
          style={{ color, fontSize: 'clamp(48px, 9vw, 96px)', letterSpacing: '-0.02em' }}
        >
          {card.value}
        </div>
        {card.caption && (
          <div
            className="inline-block mt-5 px-3 py-1.5 text-xs"
            style={{ borderRadius: 999, background: WASH, color }}
          >
            {card.caption}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CofounderPage() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [lang, setLang] = useState('ta-IN');
  const [micSupported, setMicSupported] = useState(false);
  const [notice, setNotice] = useState('');
  const [caption, setCaption] = useState('');
  const [insights, setInsights] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [turn, setTurn] = useState(0);
  const [active, setActive] = useState(0);

  // Refs hold the latest values for callbacks fired by the speech APIs.
  const messagesRef = useRef([]);
  const loadingRef = useRef(false);
  const recogRef = useRef(null);
  const sendRef = useRef(() => {});
  const touchedRef = useRef(false);
  const scrollRef = useRef(null);
  const langRef = useRef(lang);
  const mutedRef = useRef(muted);
  const handsFreeRef = useRef(handsFree);
  langRef.current = lang;
  mutedRef.current = muted;
  handsFreeRef.current = handsFree;

  useEffect(() => {
    setMicSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
    const synth = window.speechSynthesis;
    const load = () => synth?.getVoices();
    load();
    synth?.addEventListener?.('voiceschanged', load);
    return () => {
      synth?.removeEventListener?.('voiceschanged', load);
      synth?.cancel();
      if (recogRef.current) {
        recogRef.current._cancelled = true;
        recogRef.current.abort();
      }
    };
  }, []);

  // New findings: bring the stage and cards back into view (matters on phones).
  useEffect(() => {
    if (turn) scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [turn]);

  // While the cofounder talks, walk the stage through the cards (until the owner taps one).
  useEffect(() => {
    if (!speaking || insights.length < 2) return;
    const t = setInterval(() => {
      if (!touchedRef.current) setActive((a) => (a + 1) % insights.length);
    }, 6000);
    return () => clearInterval(t);
  }, [speaking, insights]);

  // ---------- text to speech ----------
  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text, onDone) => {
    const synth = window.speechSynthesis;
    if (!synth) return onDone?.();
    synth.cancel();
    const parts = chunkText(cleanForSpeech(text));
    if (!parts.length) return onDone?.();

    const code = langRef.current;
    const voices = synth.getVoices();
    const voice =
      voices.find((v) => v.lang === code) || voices.find((v) => v.lang.startsWith(code.split('-')[0]));

    setSpeaking(true);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = code;
      if (voice) u.voice = voice;
      if (i === parts.length - 1) {
        u.onend = () => {
          setSpeaking(false);
          onDone?.();
        };
        u.onerror = (e) => {
          setSpeaking(false);
          // "interrupted"/"canceled" = the user pressed stop; don't re-open the mic
          if (e.error !== 'interrupted' && e.error !== 'canceled') onDone?.();
        };
      }
      synth.speak(u);
    });
  }, []);

  // ---------- speech to text ----------
  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || loadingRef.current) return;

    window.speechSynthesis?.cancel();
    setSpeaking(false);
    if (recogRef.current) {
      recogRef.current._cancelled = true;
      recogRef.current.abort();
    }

    const r = new SR();
    r.lang = langRef.current;
    r.interimResults = true;
    r.continuous = false;
    let finalText = '';
    let interimText = '';

    r.onstart = () => {
      setListening(true);
      setNotice('');
    };
    r.onresult = (ev) => {
      interimText = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finalText += t;
        else interimText += t;
      }
      setInput((finalText + interimText).trim());
    };
    r.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setNotice('Microphone blocked. Allow mic access in your browser (the site must be on HTTPS).');
        handsFreeRef.current = false;
        setHandsFree(false);
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        setNotice(`Voice input error: ${ev.error}`);
      }
    };
    r.onend = () => {
      if (r._cancelled) return;
      setListening(false);
      recogRef.current = null;
      const text = (finalText || interimText).trim();
      if (text) {
        sendRef.current(text);
      } else if (handsFreeRef.current) {
        handsFreeRef.current = false;
        setHandsFree(false);
        setNotice("Hands-free paused: I didn't hear anything.");
      }
    };

    recogRef.current = r;
    try {
      r.start();
    } catch {
      /* already started */
    }
  }, []);

  const stopListening = useCallback(() => {
    const r = recogRef.current;
    if (r) {
      r._cancelled = true;
      r.abort();
    }
    recogRef.current = null;
    setListening(false);
  }, []);

  // ---------- send to the agent ----------
  const send = useCallback(
    async (raw) => {
      const text = (raw || '').trim();
      if (!text || loadingRef.current) return;

      window.speechSynthesis?.cancel();
      setSpeaking(false);

      const next = [...messagesRef.current, { role: 'user', content: text }];
      messagesRef.current = next;
      setInput('');
      setNotice('');
      setCaption('');
      loadingRef.current = true;
      setLoading(true);

      try {
        const res = await fetch('/api/cofounder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: next.map(({ role, content }) => ({ role, content })),
            voice: true, // short, spoken-style replies; the cards carry the numbers
            lang: langRef.current,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.reply) {
          throw new Error(
            res.status === 401 || res.status === 403
              ? 'Your admin session expired. Please log in again.'
              : data.error || 'Something went wrong. Please try again.'
          );
        }

        messagesRef.current = [...messagesRef.current, { role: 'assistant', content: data.reply }];
        setCaption(cleanForSpeech(data.reply));

        if (data.insights?.length) {
          touchedRef.current = false;
          setInsights(data.insights);
          setActive(0);
          setTurn((t) => t + 1);
        }
        if (data.proposals?.length) {
          setProposals((old) => [...data.proposals, ...old.filter((o) => !data.proposals.some((p) => p.id === o.id))]);
        }

        if (!mutedRef.current) {
          speak(data.reply, () => {
            if (handsFreeRef.current) startListening();
          });
        }
      } catch (err) {
        setNotice(err.message);
        handsFreeRef.current = false;
        setHandsFree(false);
        // Remove the failed question so a retry keeps the conversation valid.
        messagesRef.current = messagesRef.current.slice(0, -1);
        setInput(text);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [speak, startListening]
  );
  sendRef.current = send;

  // ---------- UI handlers ----------
  function onMicClick() {
    if (listening) recogRef.current?.stop(); // stop and send what was heard
    else startListening();
  }

  function toggleMute() {
    if (!muted) {
      stopSpeaking();
      if (handsFree) {
        handsFreeRef.current = false;
        setHandsFree(false);
        stopListening();
      }
    }
    setMuted(!muted);
  }

  function toggleHandsFree() {
    if (handsFree) {
      handsFreeRef.current = false;
      setHandsFree(false);
      stopListening();
      stopSpeaking();
    } else {
      handsFreeRef.current = true;
      mutedRef.current = false;
      setHandsFree(true);
      setMuted(false);
      startListening();
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  const orbState = listening ? 'listening' : loading ? 'thinking' : speaking ? 'speaking' : 'idle';
  const label =
    orbState === 'listening'
      ? 'Listening…'
      : orbState === 'thinking'
      ? 'Checking your store data…'
      : orbState === 'speaking'
      ? 'AI Cofounder is speaking'
      : 'AI Cofounder';
  const activeCard = insights[active] || null;

  return (
    <div className="cf-root">
      <style>{`
        @keyframes cf-bar { 0%,100% { transform: scaleY(0.3) } 50% { transform: scaleY(1) } }
        @keyframes cf-ring { 0% { transform: scale(0.95); opacity: .55 } 100% { transform: scale(1.5); opacity: 0 } }
        @keyframes cf-spin { to { transform: rotate(360deg) } }
        @keyframes cf-up { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
        @keyframes cf-fade { from { opacity: 0 } to { opacity: 1 } }
        .cf-bar { animation: cf-bar 0.9s ease-in-out infinite }
        .cf-ring { position: absolute; inset: 0; border-radius: 50%; border: 2px solid; animation: cf-ring 2s ease-out infinite }
        .cf-spin { animation: cf-spin 1.4s linear infinite }
        .cf-up { opacity: 0; animation: cf-up .45s ease forwards }
        .cf-fade { animation: cf-fade .4s ease both }
        .cf-root { display: flex; flex-direction: column; width: 100%; max-width: 100%; min-width: 0; overflow-x: clip; height: calc(100dvh - 6rem); min-height: 420px }
        .cf-head { display: flex; flex-direction: column; gap: .5rem; padding-bottom: .75rem; min-width: 0 }
        .cf-ctrls { display: flex; align-items: center; gap: .5rem; max-width: 100%; overflow-x: auto; white-space: nowrap }
        .cf-body { flex: 1 1 0; min-height: 0; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); gap: 1rem; padding-top: .75rem }
        .cf-left { display: flex; flex-direction: column; min-height: 0; min-width: 0 }
        .cf-stage-m { overflow: hidden }
        .cf-stage-d { display: none }
        @media (min-width: 640px) {
          .cf-head { flex-direction: row; align-items: center; justify-content: space-between; gap: .75rem }
          .cf-ctrls { overflow: visible }
        }
        @media (min-width: 1024px) {
          .cf-body { grid-template-columns: minmax(320px, 400px) minmax(0, 1fr); padding-top: 1rem }
          .cf-stage-m { display: none }
          .cf-stage-d { display: block; min-height: 0; overflow: hidden }
        }
        .cf-scroll { scrollbar-width: none }
        .cf-scroll::-webkit-scrollbar { display: none }
        @media (min-width: 1024px) { .cf-root { height: calc(100dvh - 7rem); min-height: 480px } }
        @media (max-width: 640px) {
          .cf-orb { transform: scale(0.78); margin: -12px 0 -10px }
        }
        @media (prefers-reduced-motion: reduce) {
          .cf-bar, .cf-ring, .cf-spin, .cf-up, .cf-fade { animation: none !important; opacity: 1 }
        }
      `}</style>

      {/* Header */}
      <div
        className="cf-head"
        style={{ borderBottom: `1px solid ${LINE}` }}
      >
        <h1 className="text-lg font-medium" style={{ color: PURPLE }}>
          AI Cofounder
        </h1>
        <div className="cf-ctrls cf-scroll">
          <Link
            href="/admin/cofounder/approvals"
            className="flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
            style={{ borderRadius: 999, background: GOLD, color: INK }}
          >
            <ClipboardCheck size={14} /> Approvals
          </Link>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Voice language"
            className="shrink-0 px-2 py-1.5 text-xs outline-none"
            style={{ border: `1px solid ${LINE}`, borderRadius: 999, background: PAPER, color: INK }}
          >
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          <Chip active={!muted} onClick={toggleMute} icon={muted ? VolumeX : Volume2} label={muted ? 'Voice off' : 'Voice on'} />
          {micSupported && (
            <Chip active={handsFree} onClick={toggleHandsFree} icon={Headphones} label="Hands-free" />
          )}
        </div>
      </div>

      {/* Body: talk panel + stage */}
      <div className="cf-body">
        {/* Left: orb, cards, input */}
        <div className="cf-left">
          <div className="shrink-0 text-center">
            <Orb state={orbState} onClick={onMicClick} />
            <p className="mt-3 text-sm font-medium" style={{ color: INK_SOFT }}>
              {label}
            </p>
            {(caption || (listening && input)) && (
              <p
                className="mt-1 text-[13px] sm:text-sm px-2 mx-auto"
                style={{
                  color: INK,
                  maxWidth: 360,
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {listening ? input : caption}
              </p>
            )}
          </div>

          <div ref={scrollRef} className="cf-scroll flex-1 min-h-0 overflow-y-auto py-3 space-y-2">
            {/* Phones: the stage sits above the cards (desktop has its own panel) */}
            {activeCard && (
              <div
                className="cf-stage-m"
                style={{
                  border: `1px solid ${LINE}`,
                  borderRadius: 14,
                  background: '#fff',
                  height: activeCard.product ? 320 : 190,
                }}
              >
                <Stage card={activeCard} />
              </div>
            )}

            {insights.length === 0 && proposals.length === 0 && !loading && (
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="w-full sm:w-auto px-3 py-2.5 text-xs text-left"
                    style={{ border: `1px solid ${LINE}`, borderRadius: 10, background: WASH, color: INK }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {insights.map((c, i) => (
              <InsightCard
                key={`${turn}-${c.id}`}
                card={c}
                index={i}
                active={i === active}
                onPick={() => {
                  touchedRef.current = true;
                  setActive(i);
                }}
              />
            ))}

            {proposals.map((p) => (
              <ProposalCard key={p.id} initial={p} />
            ))}
          </div>

          {/* Input pill */}
          <div className="shrink-0 pt-2" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
            {notice && (
              <div className="text-xs mb-2" style={{ color: '#A33' }}>
                {notice}
              </div>
            )}
            <div
              className="flex items-center gap-2 pl-4 pr-1.5 py-1.5"
              style={{ border: `1px solid ${LINE}`, borderRadius: 999, background: '#fff' }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={listening ? 'Listening…' : 'Message AI Cofounder…'}
                className="flex-1 min-w-0 bg-transparent outline-none text-base sm:text-sm"
                style={{ color: INK }}
              />
              {speaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  aria-label="Stop speaking"
                  className="grid place-items-center"
                  style={{ width: 36, height: 36, borderRadius: '50%', background: PAPER, color: INK }}
                >
                  <Square size={15} />
                </button>
              )}
              {micSupported && (
                <button
                  type="button"
                  onClick={onMicClick}
                  disabled={loading}
                  aria-label={listening ? 'Stop listening' : 'Start voice input'}
                  className={`grid place-items-center ${listening ? 'animate-pulse' : ''}`}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: listening ? GOLD : PAPER,
                    color: listening ? INK : PURPLE,
                    opacity: loading ? 0.5 : 1,
                  }}
                >
                  <Mic size={16} />
                </button>
              )}
              <button
                type="button"
                onClick={() => send(input)}
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="grid place-items-center"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: PURPLE,
                  color: PAPER,
                  opacity: loading || !input.trim() ? 0.45 : 1,
                }}
              >
                <Send size={15} />
              </button>
            </div>
            {!micSupported && (
              <p className="text-[11px] mt-2" style={{ color: INK_SOFT }}>
                Voice input isn't supported in this browser. Use Chrome, Edge or Safari for the mic.
              </p>
            )}
          </div>
        </div>

        {/* Right: stage (desktop only; on phones the cards carry the numbers) */}
        <div
          className="cf-stage-d"
          style={{ border: `1px solid ${LINE}`, borderRadius: 14, background: '#fff' }}
        >
          <Stage card={activeCard} />
        </div>
      </div>
    </div>
  );
}