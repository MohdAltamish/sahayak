// ------------------------------------------------------------------
// Sahayak Assist (/ask)
//
// Multimodal & regional-language ASHA assistant:
//   1. Chat (General/Fast + today's visit summary + starter chips)
//   2. Live Voice (two-way spoken conversation in hi/mr/ta/te/en)
//   3. Transcribe (record audio or upload audio clip -> transcript)
// ------------------------------------------------------------------

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import AppHeader, { readStoredVoiceLang } from '../components/AppHeader';
import Icon, { type IconName } from '../components/Icon';
import AssistChat from '../components/assist/AssistChat';
import AssistLiveVoice from '../components/assist/AssistLiveVoice';
import AssistTranscribe from '../components/assist/AssistTranscribe';
import { all, getSettings, type Person } from '../db';
import { useServerCaps } from '../hooks/useServerCaps';
import { listTodayVoiceVisits } from '../store/voiceVisits';
import type { AskVisitContext } from '../ai/client';
import { Notice } from '../ui/Notice';
import { ALL_VOICE_LANGS, toUiLang, type VoiceLang } from '../voice/langs';

type AssistMode = 'chat' | 'live' | 'transcribe';

const MODES: { id: AssistMode; label: string; icon: IconName }[] = [
  { id: 'chat', label: 'Chat', icon: 'chat' },
  { id: 'live', label: 'Live Voice', icon: 'activity' },
  { id: 'transcribe', label: 'Transcribe', icon: 'fileText' },
];

export default function Ask() {
  const { i18n } = useTranslation();
  const caps = useServerCaps();

  const [mode, setMode] = useState<AssistMode>('chat');
  const [voiceLang, setVoiceLang] = useState<VoiceLang>(() => readStoredVoiceLang());
  const [voiceRate, setVoiceRate] = useState(0.9);
  const [knownNames, setKnownNames] = useState<string[]>([]);
  const [visitContext, setVisitContext] = useState<AskVisitContext>({
    todayCount: 0,
    flaggedCount: 0,
    flaggedSummaries: [],
  });
  const [pendingChatQuery, setPendingChatQuery] = useState<string | null>(null);

  useEffect(() => {
    void getSettings().then((s) => {
      if (s?.voice_rate) setVoiceRate(s.voice_rate);
    });
    void all<Person>('persons')
      .then((list) => setKnownNames(list.map((p) => p.name).filter(Boolean)))
      .catch(() => {});

    const refreshVisits = () => {
      void listTodayVoiceVisits()
        .then((items) => {
          const flagged = items.filter((v) => v.danger_flag);
          setVisitContext({
            todayCount: items.length,
            flaggedCount: flagged.length,
            flaggedSummaries: flagged
              .slice(0, 5)
              .map(
                (v) =>
                  `${v.age_or_pregnancy_month || 'visit'}${v.danger_reason ? ` (${v.danger_reason})` : ''}`,
              ),
          });
        })
        .catch(() => {});
    };

    refreshVisits();
    const onLangEvent = (e: Event) => {
      const next = (e as CustomEvent<{ lang?: VoiceLang }>).detail?.lang;
      if (next) setVoiceLang(next);
    };
    window.addEventListener('sahayak-voice-lang', onLangEvent);
    window.addEventListener('sahayak-visits-changed', refreshVisits);
    return () => {
      window.removeEventListener('sahayak-voice-lang', onLangEvent);
      window.removeEventListener('sahayak-visits-changed', refreshVisits);
    };
  }, []);

  const selectLanguage = (code: VoiceLang) => {
    setVoiceLang(code);
    try {
      localStorage.setItem('sahayak_voice_lang', code);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = code;
    void i18n.changeLanguage(toUiLang(code));
    window.dispatchEvent(new CustomEvent('sahayak-voice-lang', { detail: { lang: code } }));
  };

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader lang={voiceLang} onSelectLang={setVoiceLang} />

      <div className="flex-1 py-4 flex flex-col gap-3 min-h-0">
        {/* Title & Regional Language Quick Strip */}
        <header className="space-y-2.5 shrink-0">
          <div>
            <h1 className="t-headline-md text-ink">Sahayak Assist</h1>
            <p className="t-body-md text-muted">
              Chat, real-time voice, and audio transcription
            </p>
          </div>

          {/* 3-segment mode switcher */}
          <div
            className="rounded-lg bg-container border border-ink/10 p-1 grid grid-cols-3 gap-1"
            role="tablist"
            aria-label="Assistant mode"
          >
            {MODES.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab.id)}
                  className={[
                    'min-h-[48px] rounded-md px-2 inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold transition-colors',
                    active ? 'bg-ink text-alabaster' : 'text-ink hover:bg-sand/50',
                  ].join(' ')}
                >
                  <Icon name={tab.icon} size={17} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Direct regional language chips for instant chat/talk switching */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
            role="group"
            aria-label="Conversation language"
          >
            {ALL_VOICE_LANGS.map((l) => {
              const active = l.code === voiceLang;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => selectLanguage(l.code)}
                  className={[
                    'shrink-0 min-h-[48px] px-3.5 rounded-full text-[13px] font-medium border transition-colors',
                    active
                      ? 'bg-sand text-ink border-ink'
                      : 'bg-field text-muted border-ink/10 hover:text-ink',
                  ].join(' ')}
                >
                  {l.native}
                </button>
              );
            })}
          </div>

          {caps.loaded && !caps.llm && (
            <Notice tone="lavender" icon="info">
              Live LLM Chat is inactive — Sahayak is answering locally from all 9 offline ASHA
              knowledge guides (ANC, Postnatal, Newborn/HBNC, Child, Immunisation, Anaemia,
              Infections, JSY/108 &amp; Family Planning). Add <code className="t-mono">GEMINI_API_KEY</code>{' '}
              or <code className="t-mono">LLM_API_KEY</code> anytime for AI phrasing.
            </Notice>
          )}
        </header>

        {mode === 'chat' && (
          <AssistChat
            lang={voiceLang}
            voiceRate={voiceRate}
            knownNames={knownNames}
            visitContext={visitContext}
            pendingQuery={pendingChatQuery}
            onConsumedPendingQuery={() => setPendingChatQuery(null)}
          />
        )}

        {mode === 'live' && (
          <AssistLiveVoice
            lang={voiceLang}
            voiceRate={voiceRate}
            hasLlmKey={caps.llm}
            knownNames={knownNames}
            visitContext={visitContext}
          />
        )}

        {mode === 'transcribe' && (
          <AssistTranscribe
            lang={voiceLang}
            hasSttKey={caps.stt}
            onSendToChat={(text) => {
              setPendingChatQuery(text);
              setMode('chat');
            }}
          />
        )}
      </div>
    </div>
  );
}
