// ------------------------------------------------------------------
// App
//
// Top-level router. Two states:
//   1. First run (no settings saved yet) → render <Onboarding />
//   2. Otherwise → render the app shell (Layout) with all routes
//
// On boot we also load the saved language from IndexedDB so the
// whole app starts in the ASHA's chosen language without flicker.
// ------------------------------------------------------------------

import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Analytics } from '@vercel/analytics/react';

import Onboarding from './screens/Onboarding';
import Icon from './components/Icon';
import Layout from './components/Layout';
import VoiceHome from './screens/VoiceHome';
import VisitsToday from './screens/VisitsToday';
import Today from './screens/Today';
import RecordVisit from './screens/RecordVisit';
import ReviewVisit from './screens/ReviewVisit';
import People from './screens/People';
import PersonDetail from './screens/PersonDetail';
import Ask from './screens/Ask';
import Report from './screens/Report';
import Settings from './screens/Settings';
import Supervisor from './screens/Supervisor';

import { getSettings, saveSettings, type Settings as SettingsType } from './db';
import type { AppLanguage } from './i18n';

const DEFAULT_SETTINGS: SettingsType = {
  language: 'hi',
  asha_name: 'ASHA',
  village: '',
  demo_mode: false,
  voice_rate: 0.9,
  cloud_voice: false,
};

export default function App() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [ready, setReady] = useState(false);

  // -------------------- Boot --------------------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        let s = await getSettings();
        if (!s) {
          s = DEFAULT_SETTINGS;
          await saveSettings(s);
        }
        if (cancelled) return;
        const targetLang = (s.language as AppLanguage) || 'hi';
        if (targetLang !== i18n.language) {
          void i18n.changeLanguage(targetLang);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------------------- Loading --------------------
  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-alabaster text-ink">
        <div className="text-center space-y-3">
          <span className="h-16 w-16 rounded-full bg-ink text-alabaster inline-flex items-center justify-center">
            <Icon name="mic" size={28} />
          </span>
          <p className="text-muted t-body-md">Loading…</p>
        </div>
      </div>
    );
  }

  // -------------------- Main app --------------------
  return (
    <>
      <Routes>
        <Route path="/welcome" element={<Onboarding onDone={() => navigate('/', { replace: true })} />} />
        <Route element={<Layout />}>
          <Route path="/" element={<VoiceHome />} />
          <Route path="/visits" element={<VisitsToday />} />
          <Route path="/plan" element={<Today />} />
          <Route path="/record" element={<RecordVisit />} />
          <Route path="/review" element={<ReviewVisit />} />
          <Route path="/people" element={<People />} />
          <Route path="/person/:id" element={<PersonDetail />} />
          <Route path="/ask" element={<Ask />} />
          <Route path="/report" element={<Report />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/supervisor" element={<Supervisor />} />

          {/* Redirect unknown paths to Home */}
          <Route
            path="*"
            element={<Navigate to="/" replace state={{ from: location.pathname }} />}
          />
        </Route>
      </Routes>
      <SpeedInsights />
      <Analytics />
    </>
  );
}