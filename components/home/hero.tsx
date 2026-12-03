'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, useScroll, useTransform, AnimatePresence } from 'motion/react';
import { ArrowRight, ArrowDown, Mic } from 'lucide-react';

const HeroScene = dynamic(() => import('./hero-scene'), {
  ssr: false,
});

const HERO_ANIMATION_CSS = `
@keyframes hero-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes hero-rise-in {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes hero-word-in {
  from { transform: translateY(110%) rotate(6deg); }
  to { transform: translateY(0) rotate(0deg); }
}
@keyframes hero-scroll-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(4px); }
}
@media (prefers-reduced-motion: no-preference) {
  .hero-fade {
    animation: hero-fade-in 360ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .hero-rise {
    animation: hero-rise-in 380ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .hero-word {
    animation: hero-word-in 380ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .hero-bob {
    animation: hero-scroll-bob 1.8s ease-in-out infinite;
  }
}
`;

function canRunWebGLStage(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData === true) return false;
  if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

const MOTIONS = [
  'social media does more harm than good.',
  'AI should be taught in every classroom.',
  'universities should abolish attendance.',
  'the pen is still mightier than the sword.',
  'every voice deserves the floor.',
];

// British Parliamentary speaking order
const SPEAKERS = [
  { role: 'Prime Minister', bench: 'gov' },
  { role: 'Leader of Opposition', bench: 'opp' },
  { role: 'Deputy Prime Minister', bench: 'gov' },
  { role: 'Deputy Leader of Opp.', bench: 'opp' },
  { role: 'Member of Government', bench: 'gov' },
  { role: 'Member of Opposition', bench: 'opp' },
  { role: 'Government Whip', bench: 'gov' },
  { role: 'Opposition Whip', bench: 'opp' },
] as const;

const SPEECH_SECONDS = 420;
const TICK = 10; // one real second = ten seconds of speech, so the demo cycles quickly

const ease = [0.16, 1, 0.3, 1] as const;

function MotionTicker() {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % MOTIONS.length), 3600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex items-baseline gap-2 text-sm sm:text-base text-slate-300 min-h-[1.6em] overflow-hidden">
      <span className="shrink-0 font-semibold text-white">This House believes</span>
      <span className="relative flex-1 min-w-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={i}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.45, ease }}
            className="block truncate text-amber-200"
          >
            {MOTIONS[i]}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}

/** A BP-style speech clock: 7 minutes, protected time in the first and last minute. */
function SpeechTimer() {
  const [t, setT] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setT((v) => v + TICK), 1000);
    return () => clearInterval(id);
  }, []);

  const speaker = SPEAKERS[Math.floor(t / SPEECH_SECONDS) % SPEAKERS.length];
  const elapsed = t % SPEECH_SECONDS;
  const remaining = SPEECH_SECONDS - elapsed;
  const poiOpen = elapsed >= 60 && elapsed < SPEECH_SECONDS - 60;
  const gov = speaker.bench === 'gov';
  const mm = Math.floor(remaining / 60);
  const ss = (remaining % 60).toString().padStart(2, '0');

  return (
    <div className="w-full max-w-[300px] rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl p-4 shadow-2xl">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em]">
        <span className={`flex items-center gap-1.5 font-semibold ${gov ? 'text-sky-300' : 'text-amber-300'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${gov ? 'bg-sky-400' : 'bg-amber-400'}`} />
          {gov ? 'Government' : 'Opposition'}
        </span>
        <span className={poiOpen ? 'text-emerald-300' : 'text-slate-500'}>{poiOpen ? 'POIs open' : 'Protected time'}</span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={speaker.role}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="text-sm font-semibold text-white leading-tight"
          >
            {speaker.role}
          </motion.span>
        </AnimatePresence>
        <span className="font-numbers text-3xl font-bold tabular-nums text-white leading-none">
          {mm}:{ss}
        </span>
      </div>
      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${gov ? 'bg-sky-400' : 'bg-amber-400'}`}
          style={{ width: `${(elapsed / SPEECH_SECONDS) * 100}%` }}
        />
      </div>
    </div>
  );
}

function SplitWord({ word, delayMs }: { word: string; delayMs: number }) {
  return (
    <span className="inline-block overflow-hidden align-bottom pb-[0.06em] pr-[0.08em]">
      <span
        className="inline-block hero-word"
        style={{ animationDelay: `${delayMs}ms` }}
      >
        {word}
      </span>
    </span>
  );
}

function HeroStaticStage() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-[#01030c] overflow-hidden"
    >
      {/* Subtle blue glow left (Government) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_48%_55%_at_18%_45%,rgba(59,130,246,0.16),transparent_72%)] lg:bg-[radial-gradient(ellipse_42%_60%_at_38%_48%,rgba(59,130,246,0.15),transparent_70%)]" />
      {/* Subtle amber glow right (Opposition) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_48%_55%_at_82%_45%,rgba(245,158,11,0.14),transparent_72%)] lg:bg-[radial-gradient(ellipse_42%_60%_at_86%_48%,rgba(245,158,11,0.14),transparent_70%)]" />
      {/* Warm stage spotlight cone / glow: centre-top on mobile, right-centre on desktop */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_42%_at_50%_26%,rgba(255,244,220,0.14),transparent_70%)] lg:bg-[radial-gradient(ellipse_34%_52%_at_68%_42%,rgba(255,244,220,0.16),transparent_72%)]" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 lg:left-[68%] h-[65%] w-[68vw] lg:w-[34vw] bg-[conic-gradient(from_170deg_at_50%_0%,transparent_0deg,rgba(255,244,220,0.11)_12deg,rgba(255,244,220,0.03)_24deg,transparent_36deg)] blur-2xl" />
      {/* Subtle reflective stage floor sheen */}
      <div className="absolute inset-x-0 bottom-0 h-[36%] bg-[radial-gradient(ellipse_60%_40%_at_50%_100%,rgba(148,163,184,0.09),transparent_75%)] lg:bg-[radial-gradient(ellipse_45%_40%_at_68%_100%,rgba(148,163,184,0.1),transparent_75%)]" />
    </div>
  );
}

export function Hero() {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const sceneScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const sceneOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-25%']);

  const [mountScene, setMountScene] = React.useState(false);
  const [sceneReady, setSceneReady] = React.useState(false);
  const [inView, setInView] = React.useState(true);
  const [tabVisible, setTabVisible] = React.useState(true);

  React.useEffect(() => {
    if (!canRunWebGLStage()) return;

    let cancelled = false;
    let idleId: number | undefined;
    let timerId: number | undefined;

    const triggerMount = () => {
      if (cancelled) return;
      setTabVisible(!document.hidden);
      setMountScene(true);
    };

    const scheduleIdle = () => {
      if (cancelled) return;
      const win = window as Window & {
        requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(triggerMount, { timeout: 1500 });
      } else {
        timerId = window.setTimeout(triggerMount, 1000);
      }
    };

    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', scheduleIdle);
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  React.useEffect(() => {
    const el = ref.current;
    const observer =
      el && 'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (entry) setInView(entry.isIntersecting);
            },
            { threshold: 0.01 }
          )
        : null;

    if (el && observer) observer.observe(el);

    const onVisibilityChange = () => {
      setTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handleSceneReady = React.useCallback(() => {
    setSceneReady(true);
  }, []);

  const sceneActive = inView && tabVisible;

  return (
    <section
      ref={ref}
      className="relative -mt-[100px] h-[100svh] min-h-[680px] w-full overflow-hidden bg-[#01030c] text-white isolate"
    >
      <style>{HERO_ANIMATION_CSS}</style>

      {/* Static stage fallback + deferred WebGL stage */}
      <motion.div style={{ scale: sceneScale, opacity: sceneOpacity }} className="absolute inset-0 -z-10">
        <HeroStaticStage />
        {mountScene && (
          <div
            className={`absolute inset-0 transition-opacity duration-[600ms] ease-out motion-reduce:transition-none ${
              sceneReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <HeroScene active={sceneActive} onReady={handleSceneReady} />
          </div>
        )}
      </motion.div>

      {/* Legibility: darken behind the copy (left on desktop, bottom on mobile) */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#01030c] via-[#01030c]/70 to-transparent lg:bg-gradient-to-r lg:via-[#01030c]/40" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 -z-10 bg-gradient-to-b from-transparent to-[#01030c]" />

      <motion.div
        style={{ y: contentY }}
        className="relative h-full container mx-auto max-w-7xl px-4 sm:px-6 flex flex-col justify-between pt-[120px] pb-8 sm:pb-10 pointer-events-none"
      >
        {/* Top meta row */}
        <div
          style={{ animationDelay: '100ms' }}
          className="hero-fade flex items-center justify-between text-[10px] sm:text-xs uppercase tracking-[0.25em] text-slate-400 font-numbers"
        >
          <span className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            The house is in session
          </span>
          <span className="hidden md:flex items-center gap-3">
            <span className="text-sky-300">Government</span>
            <span className="text-slate-600">vs</span>
            <span className="text-amber-300">Opposition</span>
          </span>
          <span className="flex items-center gap-2">
            Scroll
            <span className="inline-flex hero-bob">
              <ArrowDown className="w-3.5 h-3.5" />
            </span>
          </span>
        </div>

        {/* Copy */}
        <div className="flex flex-col gap-7 max-w-xl lg:max-w-[46%] pointer-events-auto">
          <p
            style={{ animationDelay: '0ms' }}
            className="hero-rise flex items-center gap-2 text-xs sm:text-sm uppercase tracking-[0.3em] text-amber-200/90 font-semibold"
          >
            <Mic className="h-4 w-4" />
            Debating Society of HSTU
          </p>
          <h1 className="font-black uppercase leading-[0.86] tracking-[-0.04em] text-[15vw] sm:text-[12vw] lg:text-[7.4vw] xl:text-[112px]">
            <SplitWord word="The" delayMs={40} />{' '}
            <SplitWord word="floor" delayMs={80} />
            <br />
            <SplitWord word="is" delayMs={120} />{' '}
            <span className="font-light italic normal-case tracking-[-0.03em] text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-indigo-200 to-amber-200">
              <SplitWord word="yours." delayMs={160} />
            </span>
          </h1>

          <div
            style={{ animationDelay: '180ms' }}
            className="hero-rise flex flex-col gap-5"
          >
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
              Parliamentary debate, public speaking and critical thinking — training the sharpest voices at Hajee
              Mohammad Danesh Science and Technology University.
            </p>
            <MotionTicker />
            <div className="flex flex-wrap gap-3">
              <Link
                href="/events/upcoming"
                className="group inline-flex items-center gap-2 rounded-full bg-white text-slate-950 pl-6 pr-2 h-12 font-semibold text-sm transition-transform hover:scale-[1.03]"
              >
                Join the next round
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-white transition-transform group-hover:rotate-[-45deg]">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>
              <Link
                href="/events/archive"
                className="inline-flex items-center rounded-full border border-white/20 bg-white/5 backdrop-blur-md px-6 h-12 text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                Past tournaments
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Speech clock, bottom-right on desktop */}
      <div
        style={{ animationDelay: '260ms' }}
        className="hero-rise hidden lg:block absolute right-6 xl:right-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] bottom-10"
      >
        <SpeechTimer />
      </div>
    </section>
  );
}
