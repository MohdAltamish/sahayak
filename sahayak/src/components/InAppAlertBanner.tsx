import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { all, type Person, type Referral } from '../db';
import { buildAnmAlertSlip, buildAnmSmsUrl, buildAnmWhatsAppUrl } from '../safety/anmAlert';
import { sendPatientInAppNotification } from '../safety/patientNotify';
import { listTodayVoiceVisits, type VoiceVisit } from '../store/voiceVisits';
import Icon from './Icon';

type UrgentItem = {
  id: string;
  patientName: string;
  phone?: string;
  reason: string;
  bp?: string;
};

const STORAGE_KEY = 'sahayak_acked_alert_ids';

function loadAckedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveAckedIds(ids: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage errors in private mode
  }
}

export function notifyInAppAlertChanged() {
  try {
    window.dispatchEvent(new Event('sahayak-inapp-alert-changed'));
  } catch {
    // Non-browser environment
  }
}

export default function InAppAlertBanner() {
  const location = useLocation();
  const [urgent, setUrgent] = useState<UrgentItem[]>([]);
  const [ackedIds, setAckedIds] = useState<Set<string>>(() => loadAckedIds());
  const [notifiedId, setNotifiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [referrals, persons, voiceVisits] = await Promise.all([
      all<Referral>('referrals'),
      all<Person>('persons'),
      listTodayVoiceVisits(),
    ]);
    const nameMap = new Map(persons.map((p) => [p.id, p.name]));
    const phoneById = new Map(persons.map((p) => [p.id, p.phone?.trim()]));
    const phoneByName = new Map(
      persons.map((p) => [p.name.trim().toLowerCase(), p.phone?.trim()]),
    );
    const items: UrgentItem[] = [];
    const seen = new Set<string>();

    for (const v of voiceVisits as VoiceVisit[]) {
      if (!v.danger_flag) continue;
      const key = (v.patient_name || 'Patient').toLowerCase();
      seen.add(key);
      items.push({
        id: `vv_${v.id}`,
        patientName: v.patient_name || 'Patient',
        phone: phoneByName.get(key),
        reason: v.danger_reason || v.symptoms.join(', ') || 'Danger sign flagged',
        bp: v.readings.bp || undefined,
      });
    }

    for (const r of referrals) {
      if (r.status !== 'Pending') continue;
      const pName = nameMap.get(r.person_id) || r.person_id || 'Patient';
      if (seen.has(pName.toLowerCase())) continue;
      items.push({
        id: `ref_${r.id}`,
        patientName: pName,
        phone: phoneById.get(r.person_id) || phoneByName.get(pName.trim().toLowerCase()),
        reason: r.reason || 'Pending PHC referral',
      });
    }

    setUrgent(items);
  }, []);

  useEffect(() => {
    void load();
    const refresh = () => void load();
    window.addEventListener('sahayak-visits-changed', refresh);
    window.addEventListener('sahayak-inapp-alert-changed', refresh);
    return () => {
      window.removeEventListener('sahayak-visits-changed', refresh);
      window.removeEventListener('sahayak-inapp-alert-changed', refresh);
    };
  }, [load]);

  if (location.pathname.startsWith('/supervisor')) return null;

  const unacked = urgent.filter((item) => !ackedIds.has(item.id));
  if (unacked.length === 0) return null;

  const top = unacked[0];
  const slip = buildAnmAlertSlip({
    patientName: top.patientName,
    reasons: [top.reason],
    bp: top.bp,
  });

  const acknowledgeAll = () => {
    const next = new Set(ackedIds);
    for (const u of unacked) next.add(u.id);
    saveAckedIds(next);
    setAckedIds(next);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-2.5 mb-1 rounded-md bg-danger text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="min-w-0 flex-1 flex items-start gap-2">
        <span className="pt-0.5 shrink-0" aria-hidden="true">
          <Icon name="alert" size={18} strokeWidth={2.2} />
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-bold uppercase tracking-wide text-white/90">
            In-App Alert · {unacked.length} urgent {unacked.length === 1 ? 'case' : 'cases'}
          </p>
          <p className="text-[13px] font-semibold text-white truncate">
            {top.patientName}: {top.reason}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            void sendPatientInAppNotification({
              patientName: top.patientName,
              phone: top.phone,
              reasons: [top.reason],
              level: 'red',
              bp: top.bp,
            }).then(() => setNotifiedId(top.id));
          }}
          className="px-2.5 py-1.5 rounded bg-white text-[#1D1C1B] text-[12px] font-bold hover:opacity-90 transition-opacity"
        >
          {notifiedId === top.id ? 'Patient Notified ✓' : 'Notify Patient'}
        </button>
        <a
          href={buildAnmWhatsAppUrl(slip)}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2.5 py-1.5 rounded bg-white text-[#1D1C1B] text-[12px] font-bold hover:opacity-90 transition-opacity"
        >
          Alert ANM
        </a>
        <a
          href={buildAnmSmsUrl(slip)}
          className="px-2.5 py-1.5 rounded border border-white/60 text-white text-[12px] font-semibold hover:bg-white/15 transition-colors"
        >
          SMS
        </a>
        <Link
          to="/supervisor"
          className="px-2.5 py-1.5 rounded border border-white/60 text-white text-[12px] font-semibold hover:bg-white/15 transition-colors"
        >
          Open
        </Link>
        <button
          type="button"
          onClick={acknowledgeAll}
          aria-label="Acknowledge in-app alert"
          className="h-7 w-7 rounded inline-flex items-center justify-center text-white/85 hover:bg-white/15"
        >
          <Icon name="x" size={15} />
        </button>
      </div>
    </div>
  );
}
