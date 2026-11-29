// ------------------------------------------------------------------
// BottomNav — CareClose 4-tab bar (64px, icon + label, sand active pill)
// ------------------------------------------------------------------

import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon, { type IconName } from './Icon';

type NavItem = {
  to: string;
  icon: IconName;
  labelKey: string;
  end?: boolean;
};

const ITEMS: NavItem[] = [
  { to: '/', icon: 'mic', labelKey: 'voice_home', end: true },
  { to: '/visits', icon: 'clipboard', labelKey: 'visits_today' },
  { to: '/ask', icon: 'chat', labelKey: 'ask' },
  { to: '/people', icon: 'users', labelKey: 'people' },
  { to: '/settings', icon: 'settings', labelKey: 'settings' },
];

export default function BottomNav() {
  const { t } = useTranslation();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 bg-alabaster border-t hairline-divider z-30
                 pb-[env(safe-area-inset-bottom)]"
      aria-label="Primary navigation"
    >
      <ul className="max-w-[480px] md:max-w-[720px] mx-auto grid grid-cols-5 h-16 px-1.5 items-center">
        {ITEMS.map((item) => (
          <li key={item.to} className="flex justify-center min-w-0">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center gap-0.5 min-h-[48px] px-2.5 sm:px-4 py-1 rounded-full max-w-full',
                  'transition-colors duration-120 select-none',
                  isActive
                    ? 'bg-sand text-ink font-semibold'
                    : 'text-muted hover:text-ink font-medium',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={item.icon} size={20} strokeWidth={isActive ? 2.3 : 1.9} />
                  <span className="text-[11px] sm:text-[12px] leading-tight text-center truncate max-w-full">
                    {t(item.labelKey)}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
