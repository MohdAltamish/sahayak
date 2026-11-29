import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { useSyncState } from '../store/syncQueue';
import { useTheme } from '../store/theme';
import { useAuth } from '../store/firebaseAuth';
import { ALL_VOICE_LANGS, toUiLang, type VoiceLang } from '../voice/langs';
import { BottomSheet } from '../ui/BottomSheet';
import { getInitials } from '../ui/Initials';
import { StatusPill } from '../ui/StatusPill';
import AuthSheet from './AuthSheet';
import Icon from './Icon';
import InAppAlertBanner from './InAppAlertBanner';

const STORAGE_KEY = 'sahayak_voice_lang';

export function readStoredVoiceLang(): VoiceLang {
  try {
    const v = localStorage.getItem(STORAGE_KEY) as VoiceLang | null;
    if (v && ALL_VOICE_LANGS.some((l) => l.code === v)) return v;
  } catch {
    // Ignore storage errors in private / test contexts
  }
  return 'hi';
}

type Props = {
  lang?: VoiceLang;
  onSelectLang?: (lang: VoiceLang) => void;
};

export default function AppHeader({ lang: propLang, onSelectLang }: Props) {
  const { i18n } = useTranslation();
  const location = useLocation();
  const sync = useSyncState();
  const { resolved: themeResolved, toggle: toggleTheme } = useTheme();
  const auth = useAuth();

  const [internalLang, setInternalLang] = useState<VoiceLang>(() => readStoredVoiceLang());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [authSheetOpen, setAuthSheetOpen] = useState(false);

  const activeLang = propLang ?? internalLang;
  const activeMeta = ALL_VOICE_LANGS.find((l) => l.code === activeLang) ?? ALL_VOICE_LANGS[0];

  useEffect(() => {
    const onChanged = (e: Event) => {
      const next = (e as CustomEvent<{ lang?: VoiceLang }>).detail?.lang;
      if (next && ALL_VOICE_LANGS.some((l) => l.code === next)) {
        setInternalLang(next);
      }
    };
    window.addEventListener('sahayak-voice-lang', onChanged);
    return () => window.removeEventListener('sahayak-voice-lang', onChanged);
  }, []);

  const chooseLang = (code: VoiceLang) => {
    setInternalLang(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage errors
    }
    document.documentElement.lang = code;
    void i18n.changeLanguage(toUiLang(code));
    window.dispatchEvent(new CustomEvent('sahayak-voice-lang', { detail: { lang: code } }));
    onSelectLang?.(code);
    setSheetOpen(false);
  };

  const syncKind =
    sync.kind === 'synced' ? 'synced' : sync.kind === 'offline' ? 'offline' : 'waiting';
  const syncLabel =
    sync.kind === 'synced'
      ? 'Synced'
      : sync.kind === 'offline'
        ? 'Offline'
        : `${sync.pendingCount} waiting`;

  return (
    <>
      {/* ── App Header: 3-column grid ─────────────────────────────────────── */}
      <header className="h-14 grid grid-cols-[1fr_auto_1fr] items-center border-b hairline-divider shrink-0 -mx-5 md:-mx-8 px-4 md:px-6 gap-2">

        {/* Col 1 — Left: avatar / sign-in */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setAuthSheetOpen(true)}
            aria-label={
              auth.status === 'signed_in' && auth.user
                ? `User profile: ${auth.user.displayName}`
                : 'Sign in'
            }
            className="h-9 pl-1.5 pr-3 rounded-full bg-container border border-ink/10 text-ink
                       inline-flex items-center gap-2 text-[13px] font-medium
                       hover:bg-sand transition-colors active:scale-[0.98] max-w-[160px]"
          >
            {auth.status === 'signed_in' && auth.user ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full bg-ink text-alabaster inline-flex items-center justify-center text-[10px] font-bold shrink-0"
                >
                  {getInitials(auth.user.displayName)}
                </span>
                <span className="truncate leading-none">{auth.user.displayName.split(/\s+/)[0]}</span>
              </>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full bg-ink text-alabaster inline-flex items-center justify-center shrink-0"
                >
                  <Icon name="user" size={13} />
                </span>
                <span className="leading-none">Sign in</span>
              </>
            )}
          </button>
        </div>

        {/* Col 2 — Centre: brand logo + word-mark */}
        <Link
          to="/"
          className="t-title-md text-ink inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <img
            src="/logo-mark.png"
            alt=""
            aria-hidden="true"
            width={28}
            height={28}
            className="h-7 w-7 rounded-md shrink-0"
          />
          <span>Sahayak</span>
        </Link>

        {/* Col 3 — Right: sync pill · language · theme */}
        <div className="flex items-center justify-end gap-1.5">
          {/* Sync pill — tap goes to /visits */}
          {location.pathname === '/visits' ? (
            <span aria-live="polite" className="inline-flex">
              <StatusPill variant="header" kind={syncKind} label={syncLabel} />
            </span>
          ) : (
            <Link
              to="/visits"
              aria-label={`Sync status: ${syncLabel}`}
              className="inline-flex items-center rounded-full"
            >
              <span aria-live="polite" className="inline-flex">
                <StatusPill variant="header" kind={syncKind} label={syncLabel} />
              </span>
            </Link>
          )}

          {/* Language picker */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label={`Select language: ${activeMeta.label}`}
            className="h-9 px-2.5 rounded bg-sand text-ink inline-flex items-center gap-1
                       text-[13px] font-medium transition-transform duration-120 active:scale-[0.98]"
          >
            <span>{activeMeta.native}</span>
            <Icon name="chevronDown" size={14} />
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={themeResolved === 'dark'}
            aria-label={themeResolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={themeResolved === 'dark' ? 'Light theme' : 'Dark theme'}
            className="h-9 w-9 rounded bg-container border border-ink/10 text-ink
                       inline-flex items-center justify-center
                       hover:bg-sand transition-colors duration-120 active:scale-[0.98]"
          >
            <Icon name={themeResolved === 'dark' ? 'sun' : 'moon'} size={17} />
          </button>
        </div>
      </header>

      <InAppAlertBanner />

      <AuthSheet open={authSheetOpen} onClose={() => setAuthSheetOpen(false)} />

      <BottomSheet
        open={sheetOpen}
        title="Voice language"
        onClose={() => setSheetOpen(false)}
      >
        <div className="space-y-2.5">
          {ALL_VOICE_LANGS.map((l) => {
            const active = l.code === activeLang;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => chooseLang(l.code)}
                className={[
                  'w-full min-h-[56px] rounded px-4 flex items-center justify-between text-left transition-colors duration-120',
                  active
                    ? 'bg-sand text-ink border-[1.5px] border-ink'
                    : 'bg-field text-ink border border-ink/10',
                ].join(' ')}
              >
                <div>
                  <p className="t-title-md text-ink">{l.native}</p>
                  <p className="t-body-md text-muted">{l.label}</p>
                </div>
                {active && <Icon name="check" size={20} strokeWidth={2.4} />}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}
