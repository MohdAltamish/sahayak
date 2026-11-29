// ------------------------------------------------------------------
// People
//
// Household registry. Shows a list of every person on the device
// with a filter bar:
//   All · Pregnant · Newborns · Under 5 · Overdue
//
// Tapping a person navigates to PersonDetail, which shows their
// timeline, referrals and immunisations.
//
// All data comes from IndexedDB — this screen works fully offline.
// ------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import AppHeader from '../components/AppHeader';
import PersonForm from '../components/PersonForm';
import {
  all,
  put,
  type Person,
  type Visit,
  type Referral,
} from '../db';
import { daysBetween, fromIsoDate } from '../planner/schedules';
import Icon from '../components/Icon';
import { Button } from '../ui/Button';
import { Card, type CardVisitTone } from '../ui/Card';
import { Initials } from '../ui/Initials';
import { StatusPill } from '../ui/StatusPill';

type Filter = 'all' | 'pregnant' | 'newborn' | 'child' | 'overdue';

export default function People() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [persons, setPersons] = useState<Person[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, v, r] = await Promise.all([
        all<Person>('persons'),
        all<Visit>('visits'),
        all<Referral>('referrals'),
      ]);
      p.sort((a, b) => a.name.localeCompare(b.name));
      setPersons(p);
      setVisits(v);
      setReferrals(r);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  // Quick lookup: person_id -> has open referral.
  const openReferrals = useMemo(() => {
    const set = new Set<string>();
    for (const r of referrals) {
      if (r.status === 'Pending') set.add(r.person_id);
    }
    return set;
  }, [referrals]);

  // Quick lookup: person_id -> age in days.
  const ageInDays = useMemo(() => {
    const map = new Map<string, number>();
    const today = new Date();
    for (const p of persons) {
      if (p.dob) map.set(p.id, daysBetween(today, fromIsoDate(p.dob)));
      else if (p.delivery_date)
        map.set(p.id, daysBetween(today, fromIsoDate(p.delivery_date)));
    }
    return map;
  }, [persons]);

  // Quick lookup: person_id -> was red on their last visit.
  const redLastVisit = useMemo(() => {
    const lastByPerson = new Map<string, Visit>();
    for (const v of visits) {
      const prev = lastByPerson.get(v.person_id);
      if (!prev || v.date > prev.date) lastByPerson.set(v.person_id, v);
    }
    const set = new Set<string>();
    for (const [pid, v] of lastByPerson) {
      if (v.alert_level === 'red') set.add(pid);
    }
    return set;
  }, [visits]);

  // Apply filters + search.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return persons.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;

      switch (filter) {
        case 'pregnant':
          return p.category === 'pregnant';
        case 'newborn': {
          const age = ageInDays.get(p.id);
          return p.category === 'newborn' && age != null && age <= 42;
        }
        case 'child': {
          const age = ageInDays.get(p.id);
          return p.category === 'child' && age != null && age < 365 * 5;
        }
        case 'overdue':
          return openReferrals.has(p.id) || redLastVisit.has(p.id);
        case 'all':
        default:
          return true;
      }
    });
  }, [persons, filter, query, ageInDays, openReferrals, redLastVisit]);

  const FILTERS: { id: Filter; labelKey: string }[] = [
    { id: 'all', labelKey: 'people_filter_all' },
    { id: 'pregnant', labelKey: 'people_filter_pregnant' },
    { id: 'newborn', labelKey: 'people_filter_newborn' },
    { id: 'child', labelKey: 'people_filter_child' },
    { id: 'overdue', labelKey: 'people_filter_overdue' },
  ];

  // Helper to render a subtitle for a person card.
  const subtitleFor = (p: Person): string => {
    if (p.category === 'pregnant' && p.edd) {
      const weeks = p.lmp
        ? Math.floor(daysBetween(new Date(), fromIsoDate(p.lmp)) / 7)
        : null;
      return weeks != null
        ? `${weeks} weeks pregnant · EDD ${p.edd}`
        : `Pregnant · EDD ${p.edd}`;
    }
    if (p.category === 'newborn' && p.dob) {
      const days = ageInDays.get(p.id) ?? 0;
      return `Newborn · ${days} day${days === 1 ? '' : 's'} old`;
    }
    if (p.category === 'child' && p.dob) {
      const months = Math.floor((ageInDays.get(p.id) ?? 0) / 30);
      return `Child · ${months} month${months === 1 ? '' : 's'} old`;
    }
    if (p.category === 'mother') return 'Mother (postnatal)';
    return p.category;
  };

  const cardToneFor = (p: Person): CardVisitTone => {
    if (p.category === 'pregnant') return 'anc';
    if (p.category === 'newborn') return 'newborn';
    if (p.category === 'mother') return 'postnatal';
    if (p.category === 'child') return 'child';
    return 'unknown';
  };

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 space-y-4">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h1 className="t-headline-md text-ink">{t('people')}</h1>
            <span className="t-body-md text-muted tabular-nums">
              {shown.length} / {persons.length}
            </span>
          </div>

          <Link
            to="/supervisor"
            className="min-h-[48px] px-3 rounded-md bg-container border border-ink/10 text-ink inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-sand transition-colors"
          >
            <Icon name="shield" size={16} />
            <span>Follow-ups</span>
          </Link>
        </header>

        {/* Add a new person */}
        <Button
          variant="primary"
          size="md"
          icon="userPlus"
          fullWidth
          onClick={() => setAdding((v) => !v)}
        >
          {t('add_person')}
        </Button>

        {adding && (
          <PersonForm
            defaultCategory="pregnant"
            onCancel={() => setAdding(false)}
            onSave={async (np) => {
              await put('persons', np);
              setAdding(false);
              await load();
            }}
          />
        )}

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search_person')}
            className="w-full min-h-[56px] rounded-md bg-field border-[1.5px] border-outline pl-11 pr-4 t-body text-ink placeholder:text-muted focus:border-ink"
          />
          <span
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          >
            <Icon name="search" size={18} />
          </span>
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={[
                  'shrink-0 min-h-[48px] px-4 rounded-full border t-label transition-colors duration-120',
                  active
                    ? 'bg-sand text-ink border-ink'
                    : 'bg-container text-ink border-ink/10 hover:bg-sand',
                ].join(' ')}
              >
                {t(f.labelKey)}
              </button>
            );
          })}
        </div>

        {/* Loading */}
        {loading && (
          <p className="text-center py-8 text-muted t-body-md">
            {t('common_loading')}
          </p>
        )}

        {/* Empty state */}
        {!loading && shown.length === 0 && (
          <Card variant="plain" className="text-center space-y-4 py-8">
            <span className="inline-flex h-12 w-12 rounded-full bg-container text-ink items-center justify-center">
              <Icon name="users" size={24} />
            </span>
            <div className="space-y-1">
              <p className="t-title text-ink">{t('no_people')}</p>
              <p className="t-body-md text-muted">{t('no_people_hint')}</p>
            </div>
            <Button variant="primary" icon="mic" onClick={() => navigate('/')}>
              {t('record_visit')}
            </Button>
          </Card>
        )}

        {/* List */}
        {!loading && shown.length > 0 && (
          <ul className="space-y-3">
            {shown.map((p) => {
              const overdue =
                openReferrals.has(p.id) || redLastVisit.has(p.id);
              const tone = cardToneFor(p);

              return (
                <li key={p.id}>
                  <Link to={`/person/${p.id}`} className="block rounded-lg">
                    <Card
                      variant="visit"
                      visitType={tone}
                      interactive
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <Initials name={p.name} />
                        <div className="min-w-0 flex-1">
                          <p className="t-title-md text-ink truncate">{p.name}</p>
                          <p className="t-body-md text-muted truncate">{subtitleFor(p)}</p>
                        </div>
                      </div>
                      {overdue && <StatusPill kind="flagged" label="Overdue" />}
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}