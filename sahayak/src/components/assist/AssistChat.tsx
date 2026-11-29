import { useCallback, useEffect, useRef, useState } from 'react';

import Icon from '../Icon';
import { askDidi, type AskHistoryItem, type AskVisitContext } from '../../ai/client';
import { speak as speakOut, stopSpeaking } from '../../speech/SpeechOutput';
import { WebSpeechInput } from '../../speech/WebSpeechInput';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import type { VoiceLang } from '../../voice/langs';
import { ASSIST_STRINGS } from './assistLocales';

export type ChatTurn = {
  id: string;
  q: string;
  a: string;
  sources: string[];
  refused?: boolean;
  mode?: 'llm' | 'offline' | 'refused' | 'error';
};

type Props = {
  lang: VoiceLang;
  voiceRate: number;
  knownNames: string[];
  visitContext: AskVisitContext;
  pendingQuery?: string | null;
  onConsumedPendingQuery?: () => void;
};

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export default function AssistChat({
  lang,
  voiceRate,
  knownNames,
  visitContext,
  pendingQuery,
  onConsumedPendingQuery,
}: Props) {
  const strings = ASSIST_STRINGS[lang] ?? ASSIST_STRINGS.en;

  const [speed, setSpeed] = useState<'general' | 'fast'>('general');
  const [question, setQuestion] = useState('');
  const [log, setLog] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const speechRef = useRef<WebSpeechInput | null>(null);
  const speechSupported = WebSpeechInput.isSupported();

  useEffect(() => {
    return () => {
      speechRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [log, busy]);

  const send = useCallback(
    async (raw?: string) => {
      const query = (raw ?? question).trim();
      if (!query || busy) return;

      const history: AskHistoryItem[] = log.slice(-3).flatMap((entry) => [
        { role: 'user' as const, content: entry.q },
        { role: 'assistant' as const, content: entry.a },
      ]);

      setBusy(true);
      try {
        const res = await askDidi({
          question: query,
          language: lang,
          speed,
          history,
          visitContext,
          knownNames,
        });
        const refused =
          Boolean(res.refused) ||
          res.mode === 'refused' ||
          (res.sources.length === 0 &&
            /cannot advise|consult the PHC|refus/i.test(res.answer));

        setLog((prev) => [
          ...prev,
          {
            id: uid(),
            q: query,
            a: res.answer,
            sources: res.sources,
            refused,
            mode: res.mode,
          },
        ]);
        if (!raw) setQuestion('');
      } finally {
        setBusy(false);
      }
    },
    [question, busy, log, lang, speed, visitContext, knownNames],
  );

  useEffect(() => {
    if (pendingQuery && pendingQuery.trim()) {
      const q = pendingQuery.trim();
      onConsumedPendingQuery?.();
      void send(q);
    }
  }, [pendingQuery, onConsumedPendingQuery, send]);

  const handleMicToggle = async () => {
    if (listening) {
      speechRef.current?.stop();
      setListening(false);
      return;
    }
    if (!WebSpeechInput.isSupported() || busy) return;

    const base = question.trim();
    const input = new WebSpeechInput();
    speechRef.current = input;
    setListening(true);
    try {
      const res = await input.listen(lang, {
        onProgress: (fin, inter) => {
          const heard = [fin, inter].filter(Boolean).join(' ').trim();
          if (heard) setQuestion(base ? `${base} ${heard}` : heard);
        },
      });
      if (res.text.trim()) {
        setQuestion(base ? `${base} ${res.text.trim()}` : res.text.trim());
      }
    } catch {
      // Quiet fallback to typed input
    } finally {
      speechRef.current = null;
      setListening(false);
    }
  };

  const handlePlayAloud = async (entry: ChatTurn) => {
    if (speakingId === entry.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(entry.id);
    await speakOut(entry.a, lang, { rate: voiceRate });
    setSpeakingId((curr) => (curr === entry.id ? null : curr));
  };

  return (
    <div className="flex-1 flex flex-col gap-3 min-h-0">
      {/* General / Fast speed pills + Clear chat */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="inline-flex items-center gap-1 rounded-md bg-container p-1">
          {(['general', 'fast'] as const).map((modeKey) => {
            const active = speed === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                aria-pressed={active}
                onClick={() => setSpeed(modeKey)}
                className={[
                  'min-h-[48px] px-3.5 rounded text-[13px] font-semibold transition-colors',
                  active ? 'bg-sand text-ink' : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                {modeKey === 'general' ? strings.general : strings.fast}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            setSpeakingId(null);
            setLog([]);
          }}
          className="min-h-[48px] px-3 text-[13px] font-medium text-muted hover:text-ink"
        >
          {strings.clearChat}
        </button>
      </div>

      {/* Chat message area */}
      <div
        ref={listRef}
        aria-live="polite"
        className="flex-1 min-h-[220px] max-h-[380px] overflow-y-auto rounded-lg bg-container border border-ink/10 p-4 space-y-3"
      >
        {/* Welcome message */}
        <div className="space-y-1">
          <div className="max-w-[90%] rounded-lg bg-field text-ink border border-ink/10 px-4 py-3 t-body">
            {strings.welcome}
          </div>
          <p className="text-[12px] text-muted px-1">Sahayak</p>
        </div>

        {log.map((entry) => (
          <div key={entry.id} className="space-y-2.5">
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-lg rounded-tr-sm bg-ink text-alabaster px-4 py-3 t-body">
                {entry.q}
              </div>
            </div>

            <div className="space-y-1">
              <Card
                variant={entry.refused ? 'warn' : 'plain'}
                className="max-w-[94%] space-y-2 p-4"
              >
                <p className="whitespace-pre-wrap t-body text-ink">{entry.a}</p>

                {entry.sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="inline-flex items-center gap-1 text-[12px] text-muted">
                      <Icon name="fileText" size={14} />
                      <span>Sources:</span>
                    </span>
                    {entry.sources.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-container px-2.5 py-0.5 text-[12px] font-medium text-ink"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handlePlayAloud(entry)}
                    className="min-h-[48px] px-3 rounded bg-container border border-ink/10 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink hover:bg-sand transition-colors"
                  >
                    <Icon name={speakingId === entry.id ? 'stop' : 'volume'} size={15} />
                    <span>{speakingId === entry.id ? 'Stop' : 'Play aloud'}</span>
                  </button>
                  <span className="text-[11px] font-medium text-muted">
                    {entry.mode === 'llm' ? 'LLM' : 'Offline guidance'}
                  </span>
                </div>
              </Card>
              <p className="text-[12px] text-muted px-1">Sahayak</p>
            </div>
          </div>
        ))}

        {busy && (
          <Card variant="lavender" className="max-w-[60%] px-4 py-2.5">
            <p className="t-body-md text-ink">Thinking…</p>
          </Card>
        )}
      </div>

      {/* Regional starter chips */}
      <div className="flex flex-wrap gap-2 shrink-0">
        {strings.starters.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => void send(chip)}
            className="min-h-[48px] rounded-full bg-sand text-ink px-4 py-2 text-[13px] font-medium text-left hover:opacity-90 active:scale-[0.98] transition-transform"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Bottom rounded composer + Mic + Send */}
      <div className="flex items-center gap-2 shrink-0 pt-0.5">
        <button
          type="button"
          onClick={() => void handleMicToggle()}
          disabled={busy || !speechSupported}
          aria-pressed={listening}
          aria-label={
            !speechSupported
              ? 'Microphone unavailable'
              : listening
                ? 'Stop voice input'
                : 'Dictate question'
          }
          className={[
            'h-12 w-12 min-h-[48px] min-w-[48px] shrink-0 rounded-full inline-flex items-center justify-center transition-colors',
            listening
              ? 'bg-lavender text-ink ring-2 ring-ink'
              : !speechSupported
                ? 'bg-surface-variant text-muted cursor-not-allowed'
                : 'bg-container border border-ink/15 text-ink hover:bg-sand',
          ].join(' ')}
        >
          <Icon name={!speechSupported ? 'micOff' : 'mic'} size={20} />
        </button>

        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={strings.placeholder}
          aria-label={strings.placeholder}
          className="flex-1 min-w-0 min-h-[48px] rounded-full border-[1.5px] border-outline bg-field px-4 t-body text-ink placeholder:text-muted focus:border-ink"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void send();
            }
          }}
        />

        <Button
          variant="primary"
          size="md"
          icon="send"
          disabled={busy || !question.trim()}
          onClick={() => void send()}
        >
          {strings.send}
        </Button>
      </div>
    </div>
  );
}
