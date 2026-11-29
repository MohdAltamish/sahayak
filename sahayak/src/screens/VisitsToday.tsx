import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import AppHeader from '../components/AppHeader';
import Icon from '../components/Icon';
import {
  all,
  wipeAllData,
  type Immunisation,
  type Person,
  type Referral,
  type Visit,
} from '../db';
import { inferVisitType } from '../extract/inferVisitType';
import { emptyExtraction } from '../ai/schemas';
import { buildPlan, type PlanItem } from '../planner/planner';
import { useSyncState } from '../store/syncQueue';
import { listTodayVoiceVisits, type VoiceVisit } from '../store/voiceVisits';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import {
  Card,
  planActionLabel,
  planActionTone,
  VISIT_TYPE_TAG,
  type CardVisitTone,
} from '../ui/Card';
import { Initials } from '../ui/Initials';
import { Notice } from '../ui/Notice';
import { StatusPill } from '../ui/StatusPill';

function inferStoredVisitTone(v: VoiceVisit): CardVisitTone {
  const txt = `${v.age_or_pregnancy_month} ${v.symptoms.join(' ')}`;
  const ext = {
    ...emptyExtraction('other'),
    is_pregnant: /pregnant|garbh|गरोदर|கர்ப்பிணி/i.test(v.age_or_pregnancy_month),
  };
  return inferVisitType(txt, ext);
}

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}.${m} ${ampm}`;
  } catch {
    return '';
  }
}

export default function VisitsToday() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const sync = useSyncState();

  const [view, setView] = useState<'logged' | 'due'>('logged');
  const [visits, setVisits] = useState<VoiceVisit[]>([]);
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVisit, setSelectedVisit] = useState<VoiceVisit | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [items, persons, structuredVisits, referrals, imms] = await Promise.all([
        listTodayVoiceVisits(),
        all<Person>('persons'),
        all<Visit>('visits'),
        all<Referral>('referrals'),
        all<Immunisation>('immunisations'),
      ]);
      setVisits(items);
      setPlan(buildPlan(new Date(), persons, structuredVisits, referrals, imms));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const onChanged = () => void load();
    window.addEventListener('focus', onChanged);
    window.addEventListener('sahayak-visits-changed', onChanged);
    return () => {
      window.removeEventListener('focus', onChanged);
      window.removeEventListener('sahayak-visits-changed', onChanged);
    };
  }, [load]);

  const handleConfirmClear = async () => {
    await wipeAllData();
    setConfirmClearOpen(false);
    await load();
    window.location.reload();
  };

  const flaggedCount = visits.filter((v) => v.danger_flag).length;

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 flex flex-col gap-4">
        {sync.kind === 'offline' && (
          <Notice tone="warn" icon="wifiOff">
            Device is offline. Visits stay safe on this phone and sync when online.
          </Notice>
        )}

        <header className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <h1 className="t-headline-md text-ink">Visits</h1>
            <p className="t-body-md text-muted tabular-nums">
              {visits.length} logged · {flaggedCount} flagged · {plan.length} due
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to="/report"
              aria-label={t('report_title')}
              className="min-h-[48px] px-3 rounded-md bg-container border border-ink/10 text-ink inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-sand transition-colors"
            >
              <Icon name="chart" size={16} />
              <span className="hidden sm:inline">{t('report')}</span>
            </Link>
            <Link
              to="/record"
              className="min-h-[48px] px-3.5 rounded-md bg-ink text-alabaster inline-flex items-center gap-1.5 text-[13px] font-semibold hover:opacity-95 transition-opacity"
            >
              <Icon name="plus" size={16} />
              <span>Record</span>
            </Link>
          </div>
        </header>

        {/* Native 2-segment toggle integrating Today's logged visits & Due schedule */}
        <div
          className="rounded-lg bg-container border border-ink/10 p-1 grid grid-cols-2 gap-1"
          role="tablist"
          aria-label="Visit list view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'logged'}
            onClick={() => setView('logged')}
            className={[
              'min-h-[48px] rounded-md px-3 text-[13px] font-semibold transition-colors tabular-nums',
              view === 'logged' ? 'bg-ink text-alabaster' : 'text-ink hover:bg-sand/50',
            ].join(' ')}
          >
            Logged today ({visits.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'due'}
            onClick={() => setView('due')}
            className={[
              'min-h-[48px] rounded-md px-3 text-[13px] font-semibold transition-colors tabular-nums',
              view === 'due' ? 'bg-ink text-alabaster' : 'text-ink hover:bg-sand/50',
            ].join(' ')}
          >
            Due next ({plan.length})
          </button>
        </div>

        {loading && <p className="text-center py-8 text-muted t-body-md">{t('common_loading')}</p>}

        {/* Logged today panel */}
        {!loading && view === 'logged' && (
          <>
            {visits.length === 0 ? (
              <Card variant="plain" className="text-center space-y-4 py-8">
                <p className="t-title text-ink">No visits yet today. Tap the mic to log one.</p>
                <Button variant="primary" icon="mic" onClick={() => navigate('/')}>
                  Speak visit
                </Button>
              </Card>
            ) : (
              <>
                <ul className="space-y-3" aria-label="Logged visits">
                  {visits.map((v) => {
                    const tone = inferStoredVisitTone(v);
                    const summaryParts: string[] = [];
                    if (v.age_or_pregnancy_month) summaryParts.push(v.age_or_pregnancy_month);
                    if (v.readings.bp) summaryParts.push(`BP ${v.readings.bp}`);
                    else if (v.readings.weight) summaryParts.push(`Weight ${v.readings.weight}`);
                    else if (v.readings.temperature) summaryParts.push(`Temp ${v.readings.temperature}`);
                    if (summaryParts.length < 2 && v.symptoms.length > 0) {
                      summaryParts.push(v.symptoms[0]);
                    }
                    if (summaryParts.length === 0) summaryParts.push(VISIT_TYPE_TAG[tone]);

                    return (
                      <li key={v.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedVisit(v)}
                          className="w-full text-left rounded-lg"
                        >
                          <Card variant="visit" visitType={tone} interactive className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              {v.danger_flag ? (
                                <StatusPill kind="flagged" />
                              ) : (
                                <span className="text-[13px] font-medium text-muted">
                                  {VISIT_TYPE_TAG[tone]}
                                </span>
                              )}

                              <StatusPill
                                kind={v.sync_status === 'synced' ? 'synced' : 'waiting'}
                              />
                            </div>

                            <div className="flex items-center gap-3 min-w-0">
                              <Initials name={v.patient_name || 'Patient'} />
                              <div className="min-w-0 flex-1">
                                <h2 className="t-title-md text-ink truncate">
                                  {v.patient_name || 'Unnamed patient'}
                                </h2>
                                <p className="t-body text-muted tabular-nums truncate">
                                  {summaryParts.join(' · ')}
                                </p>
                              </div>
                            </div>
                          </Card>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <p className="t-body-md text-muted text-center pt-1">
                  Flagged cases are always on top
                </p>
              </>
            )}

            <div className="pt-1">
              <Button
                variant="dangerOutline"
                size="md"
                icon="trash"
                fullWidth
                onClick={() => setConfirmClearOpen(true)}
              >
                Clear all data
              </Button>
            </div>
          </>
        )}

        {/* Due next panel (integrated directly from Planner — no external-looking page chrome) */}
        {!loading && view === 'due' && (
          <>
            {plan.length === 0 ? (
              <Card variant="plain" className="text-center space-y-4 py-8">
                <p className="t-title text-ink">{t('no_visits_today')}</p>
                <p className="t-body-md text-muted">{t('no_visits_today_hint')}</p>
                <Button variant="primary" icon="plus" onClick={() => navigate('/record')}>
                  {t('record_visit')}
                </Button>
              </Card>
            ) : (
              <ul className="space-y-3" aria-label="Due follow-up visits">
                {plan.map((item) => {
                  const tone = planActionTone(item.action);
                  const params = new URLSearchParams({
                    person_id: item.person_id,
                    action: item.action,
                  });
                  return (
                    <li key={item.id}>
                      <Card variant="visit" visitType={tone} className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-muted">
                            {planActionLabel(item.action)}
                          </span>
                          <StatusPill
                            kind={
                              item.level === 'red'
                                ? 'flagged'
                                : item.level === 'amber'
                                  ? 'watch'
                                  : 'synced'
                            }
                            label={
                              item.level === 'red'
                                ? 'Urgent'
                                : item.level === 'amber'
                                  ? 'Due soon'
                                  : 'Scheduled'
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <Initials name={item.person_name} />
                            <div className="min-w-0 flex-1">
                              <Link
                                to={`/person/${item.person_id}`}
                                className="t-title-md text-ink truncate block hover:underline"
                              >
                                {item.person_name}
                              </Link>
                              <p className="t-body-md text-muted truncate">{item.title}</p>
                            </div>
                          </div>

                          <Link
                            to={`/record?${params.toString()}`}
                            className="min-h-[48px] px-4 rounded-md bg-ink text-alabaster inline-flex items-center gap-1.5 text-[13px] font-semibold shrink-0 hover:opacity-95"
                          >
                            <Icon name="mic" size={15} />
                            <span>Start</span>
                          </Link>
                        </div>

                        <p className="text-[12px] text-muted border-t hairline-divider pt-2">
                          {item.reason}
                        </p>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>

      {/* Read-only detail sheet */}
      <BottomSheet
        open={Boolean(selectedVisit)}
        title={selectedVisit?.patient_name || 'Visit details'}
        onClose={() => setSelectedVisit(null)}
      >
        {selectedVisit && (
          <div className="space-y-3 t-body text-ink">
            {selectedVisit.danger_flag && (
              <StatusPill kind="flagged" label={selectedVisit.danger_reason || 'Flagged'} />
            )}
            <p className="t-body-md text-muted">
              {selectedVisit.age_or_pregnancy_month || 'General visit'}
              {selectedVisit.created_at ? ` · ${formatShortTime(selectedVisit.created_at)}` : ''}
            </p>
            <div className="border-t hairline-divider pt-3 space-y-1.5">
              {selectedVisit.readings.bp && <p>BP: {selectedVisit.readings.bp}</p>}
              {selectedVisit.readings.weight && <p>Weight: {selectedVisit.readings.weight}</p>}
              {selectedVisit.readings.temperature && (
                <p>Temperature: {selectedVisit.readings.temperature}</p>
              )}
              {selectedVisit.readings.sugar && <p>Sugar: {selectedVisit.readings.sugar}</p>}
              {selectedVisit.symptoms.length > 0 && (
                <p>Symptoms: {selectedVisit.symptoms.join(', ')}</p>
              )}
              {selectedVisit.given.length > 0 && (
                <p>Given: {selectedVisit.given.join(', ')}</p>
              )}
              <p>Next visit: {selectedVisit.next_visit || 'Not set'}</p>
              <p className="t-mono text-muted pt-2">ID: {selectedVisit.id}</p>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Confirm clear all data dialog */}
      <BottomSheet
        open={confirmClearOpen}
        title="Clear all data?"
        onClose={() => setConfirmClearOpen(false)}
      >
        <div className="space-y-5">
          <p className="t-body text-muted">
            This removes every visit on this phone. Continue?
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setConfirmClearOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              onClick={() => void handleConfirmClear()}
            >
              Clear all
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
