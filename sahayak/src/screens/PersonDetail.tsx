// ------------------------------------------------------------------
// PersonDetail
//
// Shows everything about one person:
//   - header with key facts (e.g. "Pregnant · 32 weeks · EDD 14 Dec")
//   - due-list (next ANC / HBNC / vaccine from the planner)
//   - visit timeline (most recent first, colour-coded)
//   - referrals with status chips
//   - immunisation history
//   - primary actions: Record visit, Call (if phone), Message family
//
// All data comes from IndexedDB. No network needed.
// ------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import AppHeader from '../components/AppHeader';
import PersonForm, { ageInYears, gpaText } from '../components/PersonForm';
import {
  all,
  get,
  put,
  getSettings,
  type Person,
  type Visit,
  type Referral,
  type Immunisation,
  type Settings,
} from '../db';
import { daysBetween, fromIsoDate } from '../planner/schedules';
import { SPEECH_LOCALE, type AppLanguage } from '../i18n';
import type { Lang } from '../rules/dangerSigns';
import Icon from '../components/Icon';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { StatusPill } from '../ui/StatusPill';

export default function PersonDetail() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();

  const lang = ((i18n.language as AppLanguage) || 'en') as Lang;

  const [person, setPerson] = useState<Person | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [immunisations, setImmunisations] = useState<Immunisation[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, vs, rs, ims, s] = await Promise.all([
        get<Person>('persons', id),
        all<Visit>('visits'),
        all<Referral>('referrals'),
        all<Immunisation>('immunisations'),
        getSettings(),
      ]);
      setPerson(p ?? null);
      setVisits(
        vs.filter((v) => v.person_id === id).sort((a, b) => b.date.localeCompare(a.date)),
      );
      setReferrals(
        rs.filter((r) => r.person_id === id).sort((a, b) => {
          const aAt = a.history?.[0]?.at ?? 0;
          const bAt = b.history?.[0]?.at ?? 0;
          return bAt - aAt;
        }),
      );
      setImmunisations(
        ims.filter((i) => i.person_id === id).sort((a, b) => a.due_date.localeCompare(b.due_date)),
      );
      setSettings(s);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // ---------------- Header summary ----------------
  const header = useMemo(() => {
    if (!person) return { title: '', subtitle: '' };
    const today = new Date();

    if (person.category === 'pregnant' && person.lmp) {
      const weeks = Math.floor(daysBetween(today, fromIsoDate(person.lmp)) / 7);
      const edd = person.edd ? ` · EDD ${person.edd}` : '';
      return {
        title: person.name,
        subtitle: `Pregnant · ${weeks} weeks${edd}`,
      };
    }
    if (person.category === 'newborn' && person.dob) {
      const days = daysBetween(today, fromIsoDate(person.dob));
      return {
        title: person.name,
        subtitle: `Newborn · ${days} day${days === 1 ? '' : 's'} old`,
      };
    }
    if (person.category === 'child' && person.dob) {
      const months = Math.floor(daysBetween(today, fromIsoDate(person.dob)) / 30);
      return {
        title: person.name,
        subtitle: `Child · ${months} month${months === 1 ? '' : 's'} old`,
      };
    }
    if (person.category === 'mother' && person.delivery_date) {
      const days = daysBetween(today, fromIsoDate(person.delivery_date));
      return {
        title: person.name,
        subtitle: `Mother · ${days} day${days === 1 ? '' : 's'} after delivery`,
      };
    }
    return { title: person.name, subtitle: person.category };
  }, [person]);

  // ---------------- Due-list ----------------
  const dueItems = useMemo(() => {
    if (!person) return [];
    const items: { icon: string; label: string; detail: string }[] = [];

    // ANC
    if (person.category === 'pregnant' && person.lmp) {
      const weeks = Math.floor(
        daysBetween(new Date(), fromIsoDate(person.lmp)) / 7,
      );
      const schedule = [12, 20, 26, 30, 34, 36, 38, 40];
      const next = schedule.find((w) => w >= weeks);
      if (next != null) {
        items.push({
          icon: '🤰',
          label: t('due_next_anc'),
          detail: `Week ${next} (currently ${weeks} weeks)`,
        });
      }
    }

    // HBNC
    if (
      (person.category === 'newborn' || person.category === 'mother') &&
      person.delivery_date
    ) {
      const age = daysBetween(new Date(), fromIsoDate(person.delivery_date));
      const hbnc = [1, 3, 7, 14, 21, 28, 42];
      const next = hbnc.find((d) => d >= age);
      if (next != null) {
        items.push({
          icon: '👶',
          label: t('due_next_hbnc'),
          detail: `Day ${next} (currently day ${age})`,
        });
      }
    }

    // Next vaccine from the immunisation records
    const nextImm = immunisations.find((i) => !i.given_date);
    if (nextImm) {
      items.push({
        icon: '💉',
        label: t('due_next_vaccine'),
        detail: `${nextImm.vaccine} · ${nextImm.due_date}`,
      });
    }

    return items;
  }, [person, immunisations, t]);

  // ---------------- Helpers ----------------
  const speak = (text: string) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = SPEECH_LOCALE[(settings?.language as AppLanguage) || lang];
      u.rate = settings?.voice_rate ?? 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {
      // ignore
    }
  };

  const levelBadge = (level: Visit['alert_level']) => {
    if (level === 'red')
      return (
        <span className="text-[10px] font-bold bg-danger/10 text-danger px-2 py-0.5 rounded-full">
          🚨 RED
        </span>
      );
    if (level === 'amber')
      return (
        <span className="text-[10px] font-bold bg-watch/10 text-watch px-2 py-0.5 rounded-full">
          ⚠️ AMBER
        </span>
      );
    return (
      <span className="text-[10px] font-bold bg-safe/10 text-safe px-2 py-0.5 rounded-full">
        ✅ GREEN
      </span>
    );
  };

  const statusLabel = (status: Referral['status']): string => {
    switch (status) {
      case 'Pending':
        return t('referral_status_pending');
      case 'Reached facility':
        return t('referral_status_reached');
      case 'Treated':
        return t('referral_status_treated');
      case 'Lost':
        return t('referral_status_lost');
    }
  };

  const statusColour = (status: Referral['status']): string => {
    switch (status) {
      case 'Pending':
        return 'text-watch bg-watch/10';
      case 'Reached facility':
        return 'text-primary bg-primary/10';
      case 'Treated':
        return 'text-safe bg-safe/10';
      case 'Lost':
        return 'text-gray-500 bg-gray-100';
    }
  };

  // ---------------- Render ----------------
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

  if (!person) {
    return (
      <div className="flex-1 flex flex-col">
        <AppHeader />
        <div className="py-8 space-y-4">
          <p className="text-center text-muted">Person not found.</p>
          <Button variant="outline" fullWidth onClick={() => navigate('/people')}>
            {t('people')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 space-y-4">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h1 className="t-headline-md text-ink">{header.title}</h1>
            <p className="t-body-md text-muted mt-0.5">{header.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="min-h-[48px] px-3 rounded bg-container border border-ink/10 text-[13px] font-medium text-ink hover:bg-sand transition-colors shrink-0"
          >
            Back
          </button>
        </header>

        {/* Personal details */}
        <Card variant="plain" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="t-title-md text-ink inline-flex items-center gap-2">
              <Icon name="idCard" size={18} /> {t('details')}
            </h2>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="min-h-[48px] px-3 rounded bg-container border border-ink/10 text-[13px] font-medium text-ink inline-flex items-center gap-1"
            >
              <Icon name="edit" size={14} /> {t('edit')}
            </button>
          </div>
          {editing ? (
            <PersonForm
              initial={person}
              onCancel={() => setEditing(false)}
              onSave={async (np) => {
                await put('persons', np);
                setPerson(np);
                setEditing(false);
              }}
            />
          ) : (
            <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1.5 t-body-md">
              {(
                [
                  [t('pf_dob'), person.dob ? `${person.dob}${ageInYears(person.dob) != null ? ` (${ageInYears(person.dob)} ${t('years')})` : ''}` : ''],
                  [t('pf_phone'), person.phone ?? ''],
                  [t('pf_address'), person.address ?? ''],
                  [t('pf_gpa'), gpaText(person)],
                  [t('pf_lmp'), person.lmp ?? ''],
                  [t('pf_edd'), person.edd ?? ''],
                  [t('pf_delivery'), person.delivery_date ?? ''],
                ] as [string, string][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-ink font-medium break-words">
                      {k === t('pf_phone') ? <a href={`tel:${v}`} className="underline">{v}</a> : v}
                    </dd>
                  </div>
                ))}
            </dl>
          )}
        </Card>

        {/* Primary actions */}
        <section className="grid grid-cols-2 gap-2.5">
          <Button
            variant="primary"
            size="md"
            icon="mic"
            onClick={() => navigate(`/record?person_id=${person.id}`)}
          >
            {t('record_visit')}
          </Button>
          <Button
            variant="outline"
            size="md"
            icon="volume"
            onClick={() => speak(t('greeting', { name: person.name }))}
          >
            {t('play_aloud')}
          </Button>
        </section>

        {/* Due-list */}
        {dueItems.length > 0 && (
          <Card variant="plain" className="space-y-2.5">
            <h2 className="t-title-md text-ink inline-flex items-center gap-2">
              <Icon name="clock" size={18} /> Due
            </h2>
            <ul className="space-y-2">
              {dueItems.map((d, i) => (
                <li key={i} className="text-sm">
                  <p className="font-medium text-ink">{d.label}</p>
                  <p className="text-[12px] text-muted">{d.detail}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Timeline */}
        <section className="space-y-2.5">
          <h2 className="t-title-md text-ink">
            {t('timeline')} ({visits.length})
          </h2>
          {visits.length === 0 ? (
            <p className="t-body-md text-muted">{t('no_timeline')}</p>
          ) : (
            <ul className="space-y-2">
              {visits.map((v) => (
                <li key={v.id}>
                  <Card variant="plain" className="p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="t-body-md font-medium text-ink">
                        {v.date} · {v.type}
                      </span>
                      <StatusPill
                        kind={
                          v.alert_level === 'red'
                            ? 'flagged'
                            : v.alert_level === 'amber'
                              ? 'watch'
                              : 'synced'
                        }
                        label={v.alert_level.toUpperCase()}
                      />
                    </div>
                    {v.extraction?.summary_en && (
                      <p className="t-body-md text-muted">{v.extraction.summary_en}</p>
                    )}
                    {v.triggers.length > 0 && (
                      <ul className="space-y-0.5">
                        {v.triggers.slice(0, 3).map((trg: any, i: number) => (
                          <li key={i} className="text-[12px] text-danger-ink">
                            • {trg.label?.[lang] ?? trg.id}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Referrals */}
        <section className="space-y-2">
          <h2 className="t-title-md text-ink">
            {t('referrals')} ({referrals.length})
          </h2>
          {referrals.length === 0 ? (
            <p className="t-body-md text-muted">{t('no_referrals')}</p>
          ) : (
            <ul className="space-y-2">
              {referrals.map((r) => (
                <li key={r.id}>
                  <Card variant="plain" className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="t-title-md text-ink">{r.facility}</span>
                      <StatusPill
                        kind={r.status === 'Pending' ? 'waiting' : 'synced'}
                        label={statusLabel(r.status)}
                      />
                    </div>
                    <p className="t-body-md text-muted mt-1">{r.reason}</p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Immunisations */}
        {immunisations.length > 0 && (
          <section className="space-y-2">
            <h2 className="t-title-md text-ink">
              {t('immunisations')} ({immunisations.length})
            </h2>
            <ul className="space-y-2">
              {immunisations.map((i) => (
                <li key={i.id}>
                  <Card variant="plain" className="p-3.5">
                    <p className="t-title-md text-ink">{i.vaccine}</p>
                    <p className="t-body-md text-muted mt-0.5">
                      Due {i.due_date}
                      {i.given_date ? ` · Given ${i.given_date}` : ''}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}