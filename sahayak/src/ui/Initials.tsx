type Props = {
  name: string;
  className?: string;
};

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AS';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function Initials({ name, className = '' }: Props) {
  return (
    <span
      aria-hidden="true"
      className={[
        'h-10 w-10 shrink-0 rounded-sm bg-ink text-alabaster',
        'inline-flex items-center justify-center t-label select-none',
        className,
      ].join(' ')}
    >
      {getInitials(name)}
    </span>
  );
}
