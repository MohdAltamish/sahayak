import { useCallback, useEffect, useRef, useState } from 'react';

import Icon from '../Icon';
import { askDidi, type AskHistoryItem, type AskVisitContext } from '../../ai/client';
import { speak as speakOut, stopSpeaking } from '../../speech/SpeechOutput';
import { WebSpeechInput, type SpeechErrorReason } from '../../speech/WebSpeechInput';
import { ALL_VOICE_LANGS, type VoiceLang } from '../../voice/langs';
import { Card } from '../../ui/Card';
import { ASSIST_STRINGS } from './assistLocales';

type VoiceTurn = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

type CallPhase = 'idle' | 'listening' | 'thinking' | 'speaking';

type Props = {
  lang: VoiceLang;
  voiceRate: number;
  hasLlmKey: boolean;
  knownNames: string[];
  visitContext: AskVisitContext;
};

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export default function AssistLiveVoice({
  lang,
  voiceRate,
  hasLlmKey,
  knownNames,
  visitContext,
}: Props) {
  const strings = ASSIST_STRINGS[lang] ?? ASSIST_STRINGS.en;
  const langMeta = ALL_VOICE_LANGS.find((l) => l.code === lang) ?? ALL_VOICE_LANGS[0];

  const [callActive, setCallActive] = useState(false);
  const [phase, setPhase] = useState<CallPhase>('idle');
  const [interimText, setInterimText] = useState('');
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [typedTurn, setTypedTurn] = useState('');
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [noTtsBanner, setNoTtsBanner] = useState<string | null>(null);

  const activeRef = useRef(false);
  const turnsRef = useRef<VoiceTurn[]>([]);
  const speechRef = useRef<WebSpeechInput | null>(null);
  turnsRef.current = turns;

  const stopCall = useCallback(() => {
    activeRef.current = false;
    setCallActive(false);
    setPhase('idle');
    setInterimText('');
    speechRef.current?.abort();
    speechRef.current = null;
    stopSpeaking();
  }, []);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      speechRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const answerAndSpeak = useCallback(
    async (spokenText: string, continueLoop: boolean) => {
      const userTurn: VoiceTurn = { id: uid(), role: 'user', text: spokenText };
      const history: AskHistoryItem[] = turnsRef.current.slice(-4).map((t) => ({
        role: t.role,
        content: t.text,
      }));
      setTurns((prev) => [...prev, userTurn]);
      setPhase('thinking');
      setInterimText('');

      const res = await askDidi({
        question: spokenText,
        language: lang,
        speed: 'fast',
        history,
        visitContext,
        knownNames,
      });

      const botTurn: VoiceTurn = { id: uid(), role: 'assistant', text: res.answer };
      setTurns((prev) => [...prev, botTurn]);
      setPhase('speaking');
      setNoTtsBanner(null);

      await speakOut(res.answer, lang, {
        rate: voiceRate,
        onNoVoice: (txt) => setNoTtsBanner(txt),
      });

      if (continueLoop && activeRef.current) {
        return true;
      }
      setPhase('idle');
      return false;
    },
    [lang, voiceRate, visitContext, knownNames],
  );

  const runLoop = useCallback(async () => {
    while (activeRef.current) {
      if (!WebSpeechInput.isSupported()) {
        setBannerError(
          `Browser microphone speech recognition is unavailable here. Use the text box below to talk in ${langMeta.native}.`,
        );
        stopCall();
        return;
      }

      setPhase('listening');
      setInterimText('');
      const input = new WebSpeechInput();
      speechRef.current = input;

      try {
        const heard = await input.listen(lang, {
          onProgress: (fin, inter) => {
            setInterimText([fin, inter].filter(Boolean).join(' '));
          },
        });
        speechRef.current = null;
        if (!activeRef.current) return;

        const clean = heard.text.trim();
        if (!clean) continue;

        if (/^(stop|end call|bye|बंद|थांबा|நிறுத்து|ఆపు)\b/i.test(clean)) {
          stopCall();
          return;
        }

        const shouldContinue = await answerAndSpeak(clean, true);
        if (!shouldContinue) return;
      } catch (err: any) {
        speechRef.current = null;
        if (err?.aborted || !activeRef.current) return;
        const reason = err?.reason as SpeechErrorReason | undefined;
        if (reason === 'denied') {
          setBannerError('Microphone permission was denied. Allow mic access or type below to talk.');
          stopCall();
          return;
        }
        if (reason === 'language' || reason === 'unsupported') {
          setBannerError(
            `Browser speech recognition is not supported for ${langMeta.native} on this browser. You can still type below and listen aloud.`,
          );
          stopCall();
          return;
        }
        setBannerError('Network or mic interruption during call. Tap Start live call or type below.');
        stopCall();
        return;
      }
    }
  }, [lang, langMeta.native, answerAndSpeak, stopCall]);

  const handleToggleCall = () => {
    if (callActive) {
      stopCall();
      return;
    }
    setBannerError(null);
    activeRef.current = true;
    setCallActive(true);
    void runLoop();
  };

  const handleTypedTalk = async () => {
    const q = typedTurn.trim();
    if (!q || phase === 'thinking') return;
    setTypedTurn('');
    await answerAndSpeak(q, false);
  };

  const phaseHeadline =
    phase === 'listening'
      ? `Listening in ${langMeta.native}…`
      : phase === 'thinking'
        ? 'Thinking…'
        : phase === 'speaking'
          ? `Speaking in ${langMeta.native}…`
          : strings.liveTitleIdle;

  return (
    <div className="flex-1 flex flex-col gap-3">
      {/* Main Lavender Call Stage (Screenshot 2) */}
      <div className="rounded-lg bg-lavender text-ink p-6 sm:p-8 flex flex-col items-center text-center gap-3">
        <div className="relative inline-flex items-center justify-center">
          {(phase === 'listening' || phase === 'speaking') && (
            <span
              aria-hidden="true"
              className="absolute h-24 w-24 rounded-full bg-ink/20 animate-sahayak-pulse"
            />
          )}
          <div className="relative h-20 w-20 rounded-full bg-ink text-alabaster flex items-center justify-center">
            <Icon name="activity" size={32} strokeWidth={2} />
          </div>
        </div>

        <h2 className="t-title text-ink">{phaseHeadline}</h2>
        <p className="t-body-md text-muted">
          Two-way audio in {langMeta.native} ({langMeta.label}) ·{' '}
          {hasLlmKey ? 'Live LLM + Browser Voice' : 'Offline Guidelines + Browser Voice'}
        </p>

        <button
          type="button"
          onClick={handleToggleCall}
          className={[
            'mt-1 min-h-[48px] px-6 rounded-lg inline-flex items-center justify-center gap-2 t-label transition-transform duration-120 active:scale-[0.98]',
            callActive ? 'bg-danger text-white' : 'bg-ink text-alabaster hover:opacity-95',
          ].join(' ')}
        >
          <Icon name={callActive ? 'x' : 'mic'} size={18} />
          <span>{callActive ? strings.liveEnd : strings.liveStart}</span>
        </button>
      </div>

      {/* Dismissible alert banner if mic failed */}
      {bannerError && (
        <div
          role="alert"
          className="rounded-lg bg-danger text-white px-4 py-3 flex items-center justify-between gap-3"
        >
          <p className="t-body-md text-white">{bannerError}</p>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            className="min-h-[48px] px-2 text-white font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {noTtsBanner && (
        <div className="rounded-lg bg-warn-fill text-ink px-4 py-3 t-body-md">
          Spoken voice for {langMeta.native} unavailable on this device — read reply below.
        </div>
      )}

      {/* Live transcript panel */}
      <Card variant="plain" className="flex-1 flex flex-col justify-between gap-3 min-h-[180px]">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="t-title-md text-ink">Live transcript</h3>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setTurns([]);
                }}
                className="min-h-[48px] px-2 text-[13px] text-muted underline"
              >
                Clear
              </button>
            )}
          </div>

          {turns.length === 0 && !interimText ? (
            <p className="t-body-md text-muted">{strings.liveEmpty}</p>
          ) : (
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1" aria-live="polite">
              {turns.map((turn) => (
                <div
                  key={turn.id}
                  className={[
                    'rounded-md px-3.5 py-2.5 t-body-md',
                    turn.role === 'user'
                      ? 'bg-container text-ink ml-6'
                      : 'bg-sky/50 text-ink mr-4',
                  ].join(' ')}
                >
                  <span className="font-semibold mr-1.5">
                    {turn.role === 'user' ? 'You:' : 'Sahayak:'}
                  </span>
                  <span>{turn.text}</span>
                </div>
              ))}
              {interimText && (
                <div className="rounded-md bg-lavender/60 text-ink px-3.5 py-2 t-body-md ml-6">
                  {interimText}…
                </div>
              )}
            </div>
          )}
        </div>

        {/* Typed fallback so any browser can still test voice answers aloud */}
        <div className="flex items-center gap-2 pt-1 border-t hairline-divider">
          <input
            type="text"
            value={typedTurn}
            onChange={(e) => setTypedTurn(e.target.value)}
            placeholder={strings.livePlaceholder}
            aria-label={strings.livePlaceholder}
            className="flex-1 min-w-0 min-h-[48px] rounded-full border-[1.5px] border-outline bg-alabaster px-4 t-body text-ink placeholder:text-muted focus:border-ink"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleTypedTalk();
              }
            }}
          />
          <button
            type="button"
            onClick={() => void handleTypedTalk()}
            disabled={!typedTurn.trim() || phase === 'thinking'}
            className="min-h-[48px] px-4 rounded-lg bg-ink text-alabaster t-label disabled:opacity-50"
          >
            Speak
          </button>
        </div>
      </Card>
    </div>
  );
}
