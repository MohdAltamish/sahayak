import Icon from '../components/Icon';

export type MicButton2State = 'idle' | 'listening' | 'disabled' | 'unsupported';

type Props = {
  state: MicButton2State;
  onClick: () => void;
  labelStart?: string;
  labelStop?: string;
  labelUnsupported?: string;
};

export function MicButton2({
  state,
  onClick,
  labelStart = 'Start recording',
  labelStop = 'Stop recording',
  labelUnsupported = 'Microphone unavailable',
}: Props) {
  const isListening = state === 'listening';
  const isDisabled = state === 'disabled' || state === 'unsupported';

  return (
    <div
      className={[
        'relative inline-flex items-center justify-center',
        isListening ? 'h-[144px] w-[144px]' : 'p-1 rounded-full border-2 border-ink/10',
      ].join(' ')}
    >
      {isListening && (
        <>
          {/* 144px lavender ring + 128px border around 112px ink mic (static under prefers-reduced-motion) */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-lavender animate-sahayak-pulse"
          />
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full border-4 border-lavender"
          />
        </>
      )}

      <button
        type="button"
        onClick={onClick}
        disabled={state === 'disabled'}
        aria-pressed={isListening}
        aria-label={
          isListening
            ? labelStop
            : state === 'unsupported'
              ? labelUnsupported
              : labelStart
        }
        className={[
          'relative z-10 h-[112px] w-[112px] rounded-full flex items-center justify-center',
          'transition-transform duration-120 ease-out active:scale-95',
          isListening
            ? 'bg-ink text-alabaster'
            : isDisabled
              ? 'bg-surface-variant text-muted border-4 border-alabaster'
              : 'bg-ink text-alabaster border-4 border-alabaster hover:opacity-95',
        ].join(' ')}
      >
        <Icon
          name={state === 'unsupported' ? 'micOff' : 'mic'}
          size={44}
          strokeWidth={2}
        />
      </button>
    </div>
  );
}
