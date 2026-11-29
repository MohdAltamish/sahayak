import { useEffect, useRef } from 'react';

type Props = {
  finalText: string;
  interimText: string;
  /** Changing this key restarts the 2-second silence indicator line on new results */
  silenceKey?: string;
  showSilenceBar?: boolean;
};

export function TranscriptCard({
  finalText,
  interimText,
  silenceKey = '',
  showSilenceBar = false,
}: Props) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [finalText, interimText]);

  const hasContent = Boolean(finalText.trim() || interimText.trim());

  return (
    <div
      ref={scrollRef}
      aria-live="polite"
      className="w-full rounded-lg bg-lavender text-ink p-5 min-h-[120px] max-h-[240px] overflow-y-auto text-left flex flex-col justify-between gap-3"
    >
      {!hasContent ? (
        <p className="t-display text-muted">…</p>
      ) : (
        <p className="t-display break-words">
          {finalText && <span className="text-ink">{finalText}</span>}
          {finalText && interimText ? ' ' : ''}
          {interimText && <span className="text-muted">{interimText}</span>}
        </p>
      )}

      {showSilenceBar && hasContent && (
        <div
          aria-hidden="true"
          className="w-full h-0.5 bg-ink/15 overflow-hidden rounded-full shrink-0 motion-hide-reduced"
        >
          <div
            key={silenceKey}
            className="h-full bg-ink rounded-full animate-silence-bar"
          />
        </div>
      )}
    </div>
  );
}
