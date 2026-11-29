// ------------------------------------------------------------------
// Report
//
// Monthly summary screen. One tap produces:
//   - counts of visits by type
//   - total red and amber alerts
//   - referrals made vs completed
//   - immunisations due vs given
//   - a simple incentive tracker using EXAMPLE values that vary by
//     state (clearly labelled as such)
//
// Export options:
//   - CSV of every visit this month (id, date, type, alert)
//   - Print / PDF via the browser's print dialog
//
// All computations run on IndexedDB, offline.
// ------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import {
  all,
  getSettings,
  type Immunisation,
  type Person,
  type Referral,
  type Visit,
} from '../db';
import { buildAnmolRchCsv } from '../report/anmolExport';
import { listVoiceVisits, type VoiceVisit } from '../store/voiceVisits';
import AppHeader from '../components/AppHeader';
import Icon from '../components/Icon';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

type MonthStats = {
  visits: number;
  red: number;
  amber: number;
  green: number;
  byType: Record<string, number>;
  referralsTotal: number;
  referralsDone: number;
  vaccinesDue: number;
  vaccinesGiven: number;
};

// Example incentive amounts. Clearly labelled in the UI as "varies
// by state" — do not treat these as authoritative.
const INCENTIVES = [
  { key: 'anc', label_en: 'ANC visit', amount: 50 },
  { key: 'newborn', label_en: 'Newborn HBNC visit', amount: 75 },
  { key: 'immunisation', label_en: 'Immunisation referral', amount: 100 },
  { key: 'institutional', label_en: 'Institutional delivery escort', amount: 300 },
];

export default function Report() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<Person[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [voiceVisits, setVoiceVisits] = useState<VoiceVisit[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [immunisations, setImmunisations] = useState<Immunisation[]>([]);
  const [ashaMeta, setAshaMeta] = useState<{ ashaName?: string; village?: string }>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, v, vv, r, i, settings] = await Promise.all([
        all<Person>('persons'),
        all<Visit>('visits'),
        listVoiceVisits(),
        all<Referral>('referrals'),
        all<Immunisation>('immunisations'),
        getSettings(),
      ]);
      setPersons(p);
      setVisits(v);
      setVoiceVisits(vv);
      setReferrals(r);
      setImmunisations(i);
      setAshaMeta({ ashaName: settings?.asha_name, village: settings?.village });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Filter to the current calendar month.
  const monthVisits = useMemo(() => {
    const firstIso = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1,
    )
      .toISOString()
      .slice(0, 10);
    return visits.filter((v) => v.date >= firstIso);
  }, [visits]);

  const monthReferrals = useMemo(() => {
    const firstAt = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1,
    ).getTime();
    return referrals.filter(
      (r) => (r.history?.[0]?.at ?? 0) >= firstAt,
    );
  }, [referrals]);

  const stats: MonthStats = useMemo(() => {
    const byType: Record<string, number> = {
      anc: 0,
      newborn: 0,
      child: 0,
      postnatal: 0,
      other: 0,
    };
    let red = 0,
      amber = 0,
      green = 0;

    for (const v of monthVisits) {
      byType[v.type] = (byType[v.type] ?? 0) + 1;
      if (v.alert_level === 'red') red += 1;
      else if (v.alert_level === 'amber') amber += 1;
      else green += 1;
    }

    const referralsDone = monthReferrals.filter(
      (r) => r.status === 'Reached facility' || r.status === 'Treated',
    ).length;

    const vaccinesDue = immunisations.filter((i) => !i.given_date).length;
    const vaccinesGiven = immunisations.filter((i) => !!i.given_date).length;

    return {
      visits: monthVisits.length,
      red,
      amber,
      green,
      byType,
      referralsTotal: monthReferrals.length,
      referralsDone,
      vaccinesDue,
      vaccinesGiven,
    };
  }, [monthVisits, monthReferrals, immunisations]);

  // -------------------- Export helpers --------------------
  const exportCsv = () => {
    const csv = buildAnmolRchCsv({
      persons,
      visits: monthVisits,
      voiceVisits,
      referrals,
      village: ashaMeta.village,
      ashaName: ashaMeta.ashaName,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sahayak-anmol-rch-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printPdf = () => {
    window.print();
  };

  // -------------------- Render --------------------
  if (loading) {
    return (
      <div className="flex-1 flex flex-col">
        <AppHeader />
        <p className="text-center py-12 text-muted t-body-md">
          {t('common_loading')}
        </p>
      </div>
    );
  }

  const monthLabel = new Date().toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 space-y-4">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h1 className="t-headline-md text-ink">{t('report_title')}</h1>
            <p className="t-body-md text-muted mt-0.5">{monthLabel}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="min-h-[48px] px-3 rounded bg-container border border-ink/10 text-[13px] font-medium text-ink hover:bg-sand transition-colors"
          >
            Back
          </button>
        </header>

        {/* Primary stats */}
        <section className="grid grid-cols-2 gap-3">
          <StatTile label={t('report_visits')} value={stats.visits} />
          <StatTile label={t('report_red')} value={stats.red} tone="danger" />
          <StatTile label={t('report_amber')} value={stats.amber} tone="watch" />
          <StatTile label="Normal (Green)" value={stats.green} tone="safe" />
          <StatTile
            label={t('report_referrals')}
            value={`${stats.referralsDone} / ${stats.referralsTotal}`}
          />
          <StatTile
            label={t('report_vaccines_done')}
            value={`${stats.vaccinesGiven} / ${stats.vaccinesGiven + stats.vaccinesDue}`}
          />
        </section>

        {/* Visits by type */}
        <Card variant="plain" className="space-y-3">
          <h2 className="t-title-md text-ink">{t('report_visits')} by type</h2>
          <ul className="space-y-2 t-body-md">
            {Object.entries(stats.byType).map(([type, count]) => (
              <li key={type} className="flex items-center justify-between">
                <span className="text-muted capitalize">{type}</span>
                <span className="font-semibold text-ink tabular-nums">{count}</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Incentive tracker */}
        <Card variant="plain" className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="t-title-md text-ink">{t('report_incentives')}</h2>
            <span className="text-[12px] text-watch">{t('report_incentives_hint')}</span>
          </div>
          <table className="w-full t-body-md">
            <tbody>
              {INCENTIVES.map((row) => {
                const count =
                  row.key === 'anc'
                    ? stats.byType.anc ?? 0
                    : row.key === 'newborn'
                      ? stats.byType.newborn ?? 0
                      : row.key === 'immunisation'
                        ? stats.vaccinesGiven
                        : 0;
                const total = count * row.amount;
                return (
                  <tr key={row.key} className="border-t hairline-divider">
                    <td className="py-2.5 text-muted">{row.label_en}</td>
                    <td className="py-2.5 text-right text-muted text-[12px] tabular-nums">
                      × ₹{row.amount}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-ink tabular-nums">
                      ₹{total}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[12px] text-muted italic">
            Example rates vary by state and may differ.
          </p>
        </Card>

        {/* Export buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="primary" size="md" icon="download" onClick={exportCsv}>
            Export ANMOL CSV
          </Button>
          <Button variant="outline" size="md" icon="fileText" onClick={printPdf}>
            {t('report_print')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone?: 'danger' | 'watch' | 'safe';
}) {
  const colour =
    tone === 'danger'
      ? 'text-danger-ink'
      : tone === 'watch'
        ? 'text-watch'
        : tone === 'safe'
          ? 'text-safe'
          : 'text-ink';

  return (
    <Card variant="plain" className="p-4">
      <p className={`text-2xl font-bold leading-tight tabular-nums ${colour}`}>
        {value}
      </p>
      <p className="text-[12px] text-muted leading-tight mt-1">{label}</p>
    </Card>
  );
}