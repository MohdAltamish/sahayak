// ------------------------------------------------------------------
// Layout
//
// The shell for every signed-in screen:
//   - OfflineBadge pinned at the top
//   - <Outlet /> for the current route
//   - a floating "Record a visit" mic button (the primary action,
//     always reachable with one thumb)
//   - BottomNav pinned at the bottom
//
// The main content area is constrained to ~480px so it looks good
// one-handed on a 360px-wide cheap Android phone.
// ------------------------------------------------------------------

import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { drainQueue } from '../ai/client';
import BottomNav from './BottomNav';
import Icon from './Icon';

export default function Layout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [pressed, setPressed] = useState(false);

  // Drain offline AI queue automatically when connectivity returns.
  useEffect(() => {
    const onOnline = () => void drainQueue();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  // Scroll to top on route change so every screen starts fresh.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  // Hide bottom nav on full-screen focus states of VoiceHome
  const [navHidden, setNavHidden] = useState(false);

  useEffect(() => {
    const onNavVis = (e: Event) => {
      const hidden = Boolean((e as CustomEvent<{ hidden: boolean }>).detail?.hidden);
      setNavHidden(hidden);
    };
    window.addEventListener('sahayak-nav-visibility', onNavVis);
    return () => window.removeEventListener('sahayak-nav-visibility', onNavVis);
  }, []);

  useEffect(() => {
    if (location.pathname !== '/') {
      setNavHidden(false);
    }
  }, [location.pathname]);

  const isRecordOrReview =
    location.pathname.startsWith('/record') || location.pathname.startsWith('/review');
  const isAsk = location.pathname === '/ask';

  // Floating action bubbles stay visible across screens (except active fullscreen voice flow & record/review)
  const showVoiceFab = !navHidden && !isRecordOrReview;
  const showChatFab = !navHidden && !isRecordOrReview && !isAsk;
  const hasFabs = showVoiceFab || showChatFab;

  const goRecord = () => navigate('/record');
  const goAsk = () => navigate('/ask');

  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-ink">
      {/* Constrain width: 480px on phones, 720px on tablet/desktop */}
      <div className="w-full max-w-[480px] md:max-w-[720px] mx-auto flex-1 flex flex-col">
        {/* All routes render unified CareClose AppHeader flush at top */}
        <main
          id="main"
          className={[
            'flex-1 px-5 md:px-8 flex flex-col pt-0',
            isAsk ? 'pb-20' : hasFabs ? 'pb-36' : 'pb-24',
          ].join(' ')}
        >
          <Outlet />
        </main>

        {/* Bottom-right floating bubbles stack: AI Chatbot (Didi) + Voice Record */}
        {hasFabs && (
          <div
            className="fixed left-1/2 -translate-x-1/2 w-full max-w-[480px] md:max-w-[720px] px-4 md:px-6 pointer-events-none z-30 flex justify-end"
            style={{
              bottom: isAsk
                ? 'calc(11.5rem + env(safe-area-inset-bottom))'
                : 'calc(4.75rem + env(safe-area-inset-bottom))',
            }}
          >
            <div className="pointer-events-auto flex flex-col items-end gap-2.5">
              {showChatFab && (
                <button
                  type="button"
                  onClick={goAsk}
                  aria-label="Open AI Chatbot (Ask Didi)"
                  title="Ask Didi (AI Chatbot)"
                  className="h-14 w-14 min-h-[56px] min-w-[56px] rounded-full bg-lavender text-ink border-2 border-alabaster flex items-center justify-center active:scale-95 transition-transform duration-120 hover:opacity-95"
                >
                  <Icon name="chat" size={24} strokeWidth={2.1} />
                </button>
              )}

              {showVoiceFab && (
                <button
                  type="button"
                  onClick={goRecord}
                  onPointerDown={() => setPressed(true)}
                  onPointerUp={() => setPressed(false)}
                  onPointerLeave={() => setPressed(false)}
                  aria-label={t('record_visit')}
                  title={t('record_visit')}
                  className={[
                    'h-14 w-14 min-h-[56px] min-w-[56px] rounded-full',
                    'bg-ink text-alabaster border-2 border-alabaster',
                    'flex items-center justify-center',
                    'active:scale-95',
                    pressed ? 'scale-95' : 'scale-100',
                    'transition-transform duration-120',
                  ].join(' ')}
                >
                  <Icon name="mic" size={26} strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom tab bar (hidden during active voice listening/confirm/alert) */}
      {!navHidden && <BottomNav />}
    </div>
  );
}