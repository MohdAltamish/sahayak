// ------------------------------------------------------------------
// Today
//
// The home screen. Shows:
//   - a greeting with the ASHA's name
//   - three stat tiles (visits this month, danger signs caught,
//     pending referrals)
//   - the prioritised "Today's plan" list of PersonCards, each with
//     a plain-language "why is this first?" reason
//   - a friendly empty state when nothing is due
//
// Data comes straight from IndexedDB. No network call is required,
// so this screen works fully offline.
// ------------------------------------------------------------------

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import AppHeader from '../components/AppHeader';
import Icon from '../components/Icon';
import { all, getSettings, type Person, type Visit, type Referral, type Immunisation, type Settings } from '../db';
import { buildPlan, computeStats, type PlanItem, type TodayStats } from '../planner/planner';
import { Button } from '../ui/Button';
import { Card, planActionLabel, planActionTone } from '../ui/Card';
import { Initials } from '../ui/Initials';
import { StatusPill } from '../ui/StatusPill';

export default function Today() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [stats, setStats] = useState<TodayStats>({
    visitsThisMonth: 0,
    dangerSignsCaught: 0,
    pendingReferrals: 0,
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, persons, visits, referrals, imms] = await Promise.all([
        getSettings(),
        all<Person>('persons'),
        all<Visit>('visits'),
        all<Referral>('referrals'),
        all<Immunisation>('immunisations'),
      ]);

      setSettings(s);

      const today = new Date();
      setPlan(buildPlan(today, persons, visits, referrals, imms));
      setStats(computeStats(today, visits, referrals));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Refresh whenever the tab regains focus — the ASHA may have
    // saved a visit in another tab (or the app was backgrounded).
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  const startVisit = (item: PlanItem) => {
    const params = new URLSearchParams({
      person_id: item.person_id,
      action: item.action,
    });
    navigate(`/record?${params.toString()}`);
  };

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 space-y-5">
        <header className="flex items-baseline justify-between gap-2">
          <div>
            <h1 className="t-headline-md text-ink">{t('today_plan')}</h1>
            {settings?.village && (
              <p className="t-body-md text-muted mt-0.5">
                {t('village_label')}: {settings.village}
              </p>
            )}
          </div>
          <Link
            to="/visits"
            className="min-h-[48px] px-3 rounded bg-container border border-ink/10 inline-flex items-center text-[13px] font-medium text-ink hover:bg-sand transition-colors"
          >
            {t('visits_today')}
          </Link>
        </header>

        {/* Stats */}
        <section className="grid grid-cols-3 gap-2">
          <StatTile value={stats.visitsThisMonth} label={t('today_stats_visits')} />
          <StatTile value={stats.dangerSignsCaught} label={t('today_stats_danger')} tone="danger" />
          <StatTile value={stats.pendingReferrals} label={t('today_stats_referrals')} tone="watch" />
        </section>

        {/* Plan list */}
        <section className="space-y-3">
          {loading && (
            <p className="text-center py-8 text-muted t-body-md">{t('common_loading')}</p>
          )}

          {!loading && plan.length === 0 && (
            <Card variant="plain" className="text-center space-y-4 py-8">
              <p className="t-title text-ink">{t('no_visits_today')}</p>
              <p className="t-body-md text-muted">{t('no_visits_today_hint')}</p>
              <Button variant="primary" icon="mic" onClick={() => navigate('/record')}>
                {t('record_visit')}
              </Button>
            </Card>
          )}

          {!loading && plan.length > 0 && (
            <div className="space-y-3">
              {plan.map((item) => (
                <Card key={item.id} variant="visit" visitType={planActionTone(item.action)} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-muted">
                      {planActionLabel(item.action)}
                    </span>
                    <StatusPill
                      kind={item.level === 'red' ? 'flagged' : item.level === 'amber' ? 'watch' : 'synced'}
                      label={item.level === 'red' ? 'Urgent' : item.level === 'amber' ? 'Due soon' : 'Scheduled'}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Initials name={item.person_name} />
                      <div className="min-w-0 flex-1">
                        <p className="t-title-md text-ink truncate">{item.person_name}</p>
                        <p className="t-body-md text-muted truncate">{item.title}</p>
                      </div>
                    </div>
                    <Button variant="primary" size="md" icon="mic" onClick={() => startVisit(item)}>
                      Start
                    </Button>
                  </div>
                  <p className="text-[12px] text-muted border-t hairline-divider pt-2">{item.reason}</p>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function StatTile({
  value,
  label,
  tone,
}: {
  value: number | string;
  label: string;
  tone?: 'danger' | 'watch';
}) {
  const colour =
    tone === 'danger' ? 'text-danger-ink' : tone === 'watch' ? 'text-watch' : 'text-ink';

  return (
    <Card variant="plain" className="p-3.5">
      <p className={`text-2xl font-bold leading-tight tabular-nums ${colour}`}>{value}</p>
      <p className="text-[12px] text-muted leading-tight mt-1">{label}</p>
    </Card>
  );
}