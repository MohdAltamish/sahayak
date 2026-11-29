import type { ButtonHTMLAttributes, ReactNode } from 'react';
import Icon, { type IconName } from '../components/Icon';

export type ButtonVariant =
  | 'primary'
  | 'outline'
  | 'danger'
  | 'dangerOutline'
  | 'white'
  | 'whiteOutline'
  | 'ghost';

export type ButtonSize = 'md' | 'lg';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  fullWidth?: boolean;
  children: ReactNode;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-alabaster border border-ink',
  outline: 'bg-transparent text-ink border-[1.5px] border-ink',
  danger: 'bg-danger text-white border border-danger focus-on-dark',
  dangerOutline: 'bg-transparent text-danger-ink border-[1.5px] border-danger-ink hover:bg-danger/10',
  white: 'keep-light-surface bg-white text-[#1D1C1B] border border-white focus-on-dark',
  whiteOutline: 'bg-transparent text-white border-2 border-white hover:bg-white/10 focus-on-dark',
  ghost: 'bg-transparent text-white border border-transparent hover:bg-white/10 focus-on-dark',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[56px] px-5 text-[15px] font-semibold leading-5',
  lg: 'min-h-[64px] px-6 text-[16px] font-semibold leading-6',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={[
        'rounded-md inline-flex items-center justify-center gap-2.5 select-none',
        'transition-transform duration-120 ease-out active:scale-[0.98]',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {icon && <Icon name={icon} size={20} strokeWidth={2.1} />}
      <span>{children}</span>
    </button>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName;
  label: string;
  tone?: 'default' | 'subtle' | 'ink' | 'sand';
};

export function IconButton({
  icon,
  label,
  tone = 'default',
  className = '',
  ...rest
}: IconButtonProps) {
  const toneCls =
    tone === 'ink'
      ? 'bg-ink text-alabaster border border-ink'
      : tone === 'sand'
        ? 'bg-sand text-ink border border-sand'
        : tone === 'subtle'
          ? 'bg-container text-ink border border-ink/5'
          : 'bg-field text-ink border border-ink/15';

  return (
    <button
      type="button"
      aria-label={label}
      className={[
        'h-14 w-14 min-h-[56px] min-w-[56px] shrink-0 rounded inline-flex items-center justify-center',
        'transition-transform duration-120 ease-out active:scale-[0.98]',
        toneCls,
        className,
      ].join(' ')}
      {...rest}
    >
      <Icon name={icon} size={22} strokeWidth={2.1} />
    </button>
  );
}
