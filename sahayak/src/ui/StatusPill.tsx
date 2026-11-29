import Icon, { type IconName } from '../components/Icon';

export type PillKind = 'flagged' | 'watch' | 'synced' | 'waiting' | 'offline' | 'listening';

type Props = {
  kind: PillKind;
  label?: string;
  /** 'header' renders the sky-blue dot badge parity in Home & Visits top bars. */
  variant?: 'card' | 'header';
  className?: string;
};

const PILL_CONFIG: Record<
  PillKind,
  { icon: IconName; defaultLabel: string; classes: string; iconColor?: string }
> = {
  flagged: {
    icon: 'alert',
    defaultLabel: 'Flagged',
    classes: 'bg-danger text-white',
  },
  watch: {
    icon: 'clock',
    defaultLabel: 'Watch',
    classes: 'bg-warn-fill text-watch border border-watch/30',
    iconColor: 'text-watch',
  },
  synced: {
    icon: 'check',
    defaultLabel: 'Synced',
    classes: 'bg-field text-ink',
    iconColor: 'text-safe',
  },
  waiting: {
    icon: 'clock',
    defaultLabel: 'Waiting for network',
    classes: 'bg-warn-fill text-ink',
    iconColor: 'text-watch',
  },
  offline: {
    icon: 'wifiOff',
    defaultLabel: 'Offline',
    classes: 'bg-warn-fill text-ink',
    iconColor: 'text-watch',
  },
  listening: {
    icon: 'mic',
    defaultLabel: 'Listening',
    classes: 'bg-lavender text-ink',
  },
};

export function StatusPill({ kind, label, variant = 'card', className = '' }: Props) {
  if (variant === 'header' && kind === 'synced') {
    return (
      <span
        className={[
          'inline-flex items-center gap-1.5 rounded-full bg-sky text-ink px-3 py-1 text-[13px] font-medium leading-none shrink-0',
          className,
        ].join(' ')}
      >
        <span className="h-2 w-2 rounded-full bg-safe shrink-0" aria-hidden="true" />
        <span>{label ?? 'Synced'}</span>
      </span>
    );
  }

  const cfg = PILL_CONFIG[kind];
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium leading-none shrink-0',
        cfg.classes,
        className,
      ].join(' ')}
    >
      <Icon
        name={cfg.icon}
        size={15}
        strokeWidth={2.2}
        className={cfg.iconColor ?? ''}
      />
      <span>{label ?? cfg.defaultLabel}</span>
    </span>
  );
}
