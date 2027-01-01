import { useCallback, useEffect, useRef, useState } from 'react';
import { GraduationCap, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const DURATION_MS = 4000;
const FADE_MS = 500;

export default function WelcomeSplash() {
  const { language } = useLanguage();
  const [dismissing, setDismissing] = useState(false);
  const [hidden, setHidden] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
    setDismissing(true);
    removeTimerRef.current = setTimeout(() => setHidden(true), FADE_MS);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    hideTimerRef.current = setTimeout(dismiss, DURATION_MS);

    return () => {
      document.body.style.overflow = prevOverflow;
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
    };
  }, [dismiss]);

  if (hidden) return null;

  const isFr = language === 'fr';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={isFr ? 'Bienvenue sur la plateforme IgaHub' : 'Welcome to the IgaHub Platform'}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-sky-900 px-6 text-center text-white transition-all duration-500 ease-out ${
        dismissing ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Decorative background glows (matching login screen) */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 bg-sky-500/20 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 w-[28rem] h-[28rem] bg-blue-400/20 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-1/4 w-64 h-64 bg-sky-300/10 rounded-full blur-2xl" />

      <div className="relative z-10 flex flex-col items-center max-w-lg">
        <div className="splash-fade-up w-20 h-20 sm:w-24 sm:h-24 bg-white/10 border border-white/20 rounded-3xl flex items-center justify-center shadow-2xl backdrop-blur-sm mb-7">
          <GraduationCap className="w-10 h-10 sm:w-12 sm:h-12 text-sky-300" strokeWidth={1.75} />
        </div>

        <p
          className="splash-fade-up text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-4"
          style={{ animationDelay: '80ms' }}
        >
          Iga<span className="text-sky-400">Hub</span>
        </p>

        <h1
          className="splash-fade-up text-xl sm:text-3xl font-semibold leading-snug text-white mb-3"
          style={{ animationDelay: '180ms' }}
        >
          {isFr ? 'Bienvenue sur la plateforme IgaHub' : 'Welcome to the IgaHub Platform'}
        </h1>

        <p
          className="splash-fade-up text-sm sm:text-base text-sky-200/90 mb-10"
          style={{ animationDelay: '280ms' }}
        >
          {isFr
            ? 'Tout ce dont votre école a besoin pour fonctionner, au même endroit.'
            : 'Everything your school needs to run smoothly, in one place.'}
        </p>

        {/* 4-second progress bar */}
        <div className="w-52 sm:w-64 h-1.5 bg-white/15 rounded-full overflow-hidden mb-3">
          <div className="splash-progress h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-300" />
        </div>
        <p className="text-xs sm:text-sm text-sky-300/80">
          {isFr ? 'Chargement en cours...' : 'Loading your experience...'}
        </p>
      </div>

      <div className="absolute bottom-6 inset-x-0 z-10 flex flex-col items-center gap-3 px-6">
        <p className="flex items-center gap-1.5 text-xs text-sky-300/70">
          <ShieldCheck size={14} />
          {isFr
            ? 'Accès sécurisé pour le personnel, les élèves et les parents'
            : 'Secure access for staff, students & parents'}
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="text-xs text-white/50 hover:text-white/80 transition-colors underline-offset-4 hover:underline"
        >
          {isFr ? 'Passer' : 'Skip'}
        </button>
      </div>
    </div>
  );
}
