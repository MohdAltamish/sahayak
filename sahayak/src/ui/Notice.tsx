import type { ReactNode } from 'react';
import Icon, { type IconName } from '../components/Icon';

type Props = {
  tone?: 'lavender' | 'warn';
  icon?: IconName;
  title?: string;
  children: ReactNode;
  className?: string;
};

export function Notice({
  tone = 'lavender',
  icon = 'alert',
  title,
  children,
  className = '',
}: Props) {
  const bg = tone === 'warn' ? 'bg-warn-fill text-ink' : 'bg-lavender text-ink';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-lg px-4 py-3.5 flex items-start gap-3 ${bg} ${className}`}
    >
      <span className={`mt-0.5 shrink-0 ${tone === 'warn' ? 'text-watch' : 'text-ink'}`}>
        <Icon name={icon} size={20} strokeWidth={2.1} />
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        {title && (
          <p className={`t-label ${tone === 'warn' ? 'text-watch' : 'text-ink'}`}>{title}</p>
        )}
        <p className="t-body-md text-ink">{children}</p>
      </div>
    </div>
  );
}
