// ------------------------------------------------------------------
// Supervisor
//
// One screen where an ASHA supervisor (or the ASHA herself) can check
// everything recorded on this phone:
//   - Needs action: red / amber alerts, overdue visits, open
//     referrals, each with a "Remind" button that opens WhatsApp
//     with a ready reminder for that family
//   - Full register: every person with DOB / age, phone, address,
//     G P A, EDD, last visit and its alert level
//   - Export all data as one CSV file, or share a short summary on
//     WhatsApp with the supervisor
//
// Data stays on the phone (IndexedDB). Nothing is uploaded unless the
// ASHA chooses to export or share it.
// ------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import AppHeader from '../components/AppHeader';
import {
  all,
  getSettings,
  type Person,
  type Visit,
  type Referral,
  type Immunisation,
  type Settings,
} from '../db';
import { buildPlan, type PlanItem } from '../planner/planner';
import { daysBetween, fromIsoDate } from '../planner/schedules';
import { ageInYears, gpaText } from '../components/PersonForm';
import Icon from '../components/Icon';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { StatusPill } from '../ui/StatusPill';

// Indian mobile numbers: add the 91 country code for WhatsApp links.
function waNumber(phone?: string): string | null {
  const d = (phone || '').replace(/\D/g, '');
  if (d.length === 10) return '91' + d;
  if (d.length === 12 && d.startsWith('91')) return d;
  if (d.length === 11 && d.startsWith('0')) return '91' + d.slice(1);
  return d.length >= 10 ? d : null;
}

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

const LEVEL_STYLE: Record<string, string> = {
  red: 'bg-danger/10 text-danger',
  amber: 'bg-watch/10 text-watch',
  green: 'bg-safe/10 text-safe',
};

export default function Supervisor() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<Person[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [immunisations, setImmunisations] = useState<Immunisation[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, v, r, i, s] = await Promise.all([
        all<Person>('persons'),
        all<Visit>('visits'),
        all<Referral>('referrals'),
        all<Immunisation>('immunisations'),
        getSettings(),
      ]);
      p.sort((a, b) => a.name.localeCompare(b.name));
      setPersons(p);
      setVisits(v);
      setReferrals(r);
      setImmunisations(i);
      setSettings(s);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const plan = useMemo(
    () => buildPlan(new Date(), persons, visits, referrals, immunisations),
    [persons, visits, referrals, immunisations],
  );

  const personById = useMemo(() => new Map(persons.map((p) => [p.id, p])), [persons]);

  const lastVisit = useMemo(() => {
    const m = new Map<string, Visit>();
    for (const v of visits) {
      const cur = m.get(v.person_id);
      if (!cur || v.date > cur.date) m.set(v.person_id, v);
    }
    return m;
  }, [visits]);

  // Items that need the supervisor's attention: today's urgent plan
  // items, plus anyone whose last visit was RED/AMBER, plus anyone in
  // a priority group not visited for more than 30 days.
  const needsAction: PlanItem[] = useMemo(() => {
    const out: PlanItem[] = plan.filter(
      (i) =>
        i.level === 'red' ||
        i.level === 'amber' ||
        (i.overdue_days ?? 0) > 0 ||
        i.action === 'referral_followup',
    );
    const seen = new Set(out.map((i) => i.person_id));
    const today = new Date();
    for (const p of persons) {
      if (seen.has(p.id)) continue;
      const lv = lastVisit.get(p.id);
      const since = lv ? daysBetween(today, fromIsoDate(lv.date)) : null;
      if (lv && lv.alert_level !== 'green') {
        out.push({
          id: `sup_${p.id}`,
          person_id: p.id,
          person_name: p.name,
          priority: lv.alert_level === 'red' ? 0 : 3,
          level: lv.alert_level,
          title: `Last visit ${lv.alert_level.toUpperCase()}: check follow-up`,
          reason: `Last visit ${lv.date}`,
          action: 'red_alert',
          overdue_days: since ?? undefined,
        });
      } else if (
        ['pregnant', 'mother', 'newborn', 'child'].includes(p.category) &&
        (since == null || since > 30)
      ) {
        out.push({
          id: `sup_${p.id}`,
          person_id: p.id,
          person_name: p.name,
          priority: 5,
          level: 'amber',
          title: since == null ? 'No visit recorded yet' : 'Routine visit overdue',
          reason: since == null ? 'Registered, not visited' : `Last visit ${lv!.date}`,
          action: p.category === 'pregnant' ? 'anc' : p.category === 'mother' ? 'postnatal' : p.category === 'newborn' ? 'newborn' : 'child',
          overdue_days: since == null ? undefined : since - 30,
        });
      }
    }
    return out.sort((a, b) => a.priority - b.priority || (b.overdue_days ?? 0) - (a.overdue_days ?? 0));
  }, [plan, persons, lastVisit]);

  const openRef = useMemo(() => {
    const m = new Map<string, Referral>();
    for (const r of referrals) if (r.status === 'Pending') m.set(r.person_id, r);
    return m;
  }, [referrals]);

  const counts = useMemo(() => {
    let red = 0,
      amber = 0;
    for (const p of persons) {
      const lv = lastVisit.get(p.id)?.alert_level;
      if (lv === 'red') red++;
      else if (lv === 'amber') amber++;
    }
    return { red, amber, overdue: needsAction.filter((i) => (i.overdue_days ?? 0) > 0).length };
  }, [persons, lastVisit, needsAction]);

  // -------------------- Actions --------------------
  const remind = (item: PlanItem) => {
    const p = personById.get(item.person_id);
    const num = waNumber(p?.phone);
    if (!num) return;
    const msg = t('sup_reminder_msg', { name: item.person_name, reason: item.title });
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const shareSummary = () => {
    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      `ASHA Voice report ${today}`,
      `ASHA: ${settings?.asha_name || '-'} · Village: ${settings?.village || '-'}`,
      `People: ${persons.length} · Visits: ${visits.length}`,
      `RED: ${counts.red} · AMBER: ${counts.amber} · Overdue: ${counts.overdue} · Open referrals: ${openRef.size}`,
      '',
      `${t('sup_needs_action')}:`,
      ...needsAction.slice(0, 15).map((i) => `- ${i.person_name}: ${i.title} (${i.level.toUpperCase()})`),
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  const exportAll = () => {
    const header = [
      'name', 'type', 'dob', 'age_years', 'phone', 'address', 'G', 'P', 'A', 'lmp', 'edd',
      'delivery_date', 'visits_total', 'last_visit_date', 'last_visit_type', 'last_alert',
      'last_summary', 'open_referral', 'next_action', 'next_action_level',
    ];
    const rows = persons.map((p) => {
      const lv = lastVisit.get(p.id);
      const next = plan.find((i) => i.person_id === p.id);
      return [
        p.name, p.category, p.dob, ageInYears(p.dob) ?? '', p.phone, p.address,
        p.gravida, p.para, p.abortus, p.lmp, p.edd, p.delivery_date,
        visits.filter((v) => v.person_id === p.id).length,
        lv?.date, lv?.type, lv?.alert_level, lv?.extraction?.summary_en,
        openRef.get(p.id)?.reason, next?.title, next?.level,
      ].map(csvCell).join(',');
    });
    const csv = '﻿' + [header.join(','), ...rows].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `asha-voice-register-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col">
        <AppHeader />
        <p className="text-center text-muted py-10 t-body-md">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 space-y-4">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h1 className="t-headline-md text-ink inline-flex items-center gap-2">
              <Icon name="shield" size={22} />
              <span>Follow-up register</span>
            </h1>
            <p className="t-body-md text-muted mt-0.5">{t('sup_note')}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="min-h-[48px] px-3 rounded bg-container border border-ink/10 text-[13px] font-medium text-ink hover:bg-sand transition-colors shrink-0"
          >
            Back
          </button>
        </header>

        {/* Quick counts */}
        <section className="grid grid-cols-4 gap-2 text-center">
          {[
            [t('sup_people'), persons.length, 'text-ink'],
            ['RED', counts.red, 'text-danger-ink'],
            ['AMBER', counts.amber, 'text-watch'],
            [t('sup_overdue'), counts.overdue, 'text-watch'],
          ].map(([label, n, cls]) => (
            <Card key={String(label)} variant="plain" className="p-2.5">
              <p className={`text-xl font-bold tabular-nums ${cls}`}>{n as number}</p>
              <p className="text-[11px] text-muted leading-tight">{label as string}</p>
            </Card>
          ))}
        </section>

        {/* Export / share */}
        <section className="grid grid-cols-2 gap-2.5">
          <Button variant="primary" size="md" icon="download" onClick={exportAll}>
            {t('sup_export_all')}
          </Button>
          <Button variant="outline" size="md" icon="send" onClick={shareSummary}>
            {t('sup_share')}
          </Button>
        </section>

        {/* Needs action */}
        <Card variant="plain" className="space-y-3">
          <h2 className="t-title-md text-ink inline-flex items-center gap-2">
            <Icon name="alert" size={18} className="text-danger-ink" />
            <span>
              {t('sup_needs_action')} ({needsAction.length})
            </span>
          </h2>
          {needsAction.length === 0 ? (
            <p className="t-body-md text-muted">{t('sup_nothing')}</p>
          ) : (
            <ul className="divide-y hairline-divider">
              {needsAction.map((i) => {
                const hasPhone = !!waNumber(personById.get(i.person_id)?.phone);
                return (
                  <li key={i.id} className="py-2.5 flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/person/${i.person_id}`}
                          className="t-title-md text-ink truncate hover:underline"
                        >
                          {i.person_name}
                        </Link>
                        <StatusPill
                          kind={
                            i.level === 'red'
                              ? 'flagged'
                              : i.level === 'amber'
                                ? 'watch'
                                : 'synced'
                          }
                          label={i.level.toUpperCase()}
                        />
                      </div>
                      <p className="t-body-md text-muted">{i.title}</p>
                      <p className="text-[12px] text-muted">
                        {i.reason}
                        {(i.overdue_days ?? 0) > 0 ? ` · ${i.overdue_days} d ${t('sup_overdue')}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remind(i)}
                      disabled={!hasPhone}
                      className="shrink-0 min-h-[48px] px-3 rounded-md text-[13px] font-semibold bg-safe text-white disabled:bg-surface-variant disabled:text-muted"
                    >
                      {hasPhone ? (
                        <span className="inline-flex items-center gap-1">
                          <Icon name="bell" size={14} /> {t('sup_remind')}
                        </span>
                      ) : (
                        t('sup_no_phone')
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Full register */}
        <section className="space-y-2.5">
          <h2 className="t-title-md text-ink inline-flex items-center gap-2">
            <Icon name="clipboard" size={18} />
            <span>
              {t('sup_register')} ({persons.length})
            </span>
          </h2>
          <ul className="space-y-2">
            {persons.map((p) => {
              const lv = lastVisit.get(p.id);
              const age = ageInYears(p.dob);
              const gpa = gpaText(p);
              return (
                <li key={p.id}>
                  <Card variant="plain" className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link to={`/person/${p.id}`} className="t-title-md text-ink truncate hover:underline">
                        {p.name}
                      </Link>
                      {lv && (
                        <StatusPill
                          kind={
                            lv.alert_level === 'red'
                              ? 'flagged'
                              : lv.alert_level === 'amber'
                                ? 'watch'
                                : 'synced'
                          }
                          label={lv.alert_level.toUpperCase()}
                        />
                      )}
                    </div>
                    <p className="text-[12px] text-muted">
                      {t('cat_' + p.category)}
                      {p.dob ? ` · ${t('pf_dob')}: ${p.dob}${age != null ? ` (${age} ${t('years')})` : ''}` : ''}
                      {gpa ? ` · ${gpa}` : ''}
                      {p.edd ? ` · EDD ${p.edd}` : ''}
                    </p>
                    <p className="text-[12px] text-muted">
                      {p.phone ? (
                        <a href={`tel:${p.phone}`} className="text-ink underline inline-flex items-center gap-1">
                          <Icon name="phone" size={12} /> {p.phone}
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Icon name="phone" size={12} /> {t('sup_no_phone')}
                        </span>
                      )}
                      {p.address ? (
                        <span className="inline-flex items-center gap-1 ml-2">
                          <Icon name="pin" size={12} /> {p.address}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[12px] text-muted">
                      {t('sup_last_visit')}: {lv ? `${lv.date} (${lv.type})` : t('sup_no_visit')}
                      {openRef.has(p.id) ? ` · ${t('sup_open_referral')}` : ''}
                    </p>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
