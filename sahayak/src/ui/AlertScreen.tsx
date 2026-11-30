import { useEffect, useRef, useState } from 'react';
import { put, uid, type Referral } from '../db';
import type { Result } from '../rules/engine';
import { buildAnmAlertSlip, buildAnmSmsUrl, buildAnmWhatsAppUrl } from '../safety/anmAlert';
import {
  buildPatientAlertMessage,
  buildPatientSmsUrl,
  buildPatientWhatsAppUrl,
  findPatientPhone,
  sendPatientInAppNotification,
} from '../safety/patientNotify';
import { toUiLang, type VoiceLang } from '../voice/langs';
import { SPOKEN_LINES } from '../voice/lines';
import { notifyInAppAlertChanged } from '../components/InAppAlertBanner';
import Icon from '../components/Icon';
import { Button } from './Button';

type Props = {
  result: Result;
  lang: VoiceLang;
  patientName: string;
  visitId?: string;
  symptomsSummary?: string;
  showContinue?: boolean;
  onClose: () => void;
};

export function AlertScreen({
  result,
  lang,
  patientName,
  visitId = '',
  symptomsSummary = '',
  showContinue = true,
  onClose,
}: Props) {
  const uiLang = toUiLang(lang);
  const [referralSaved, setReferralSaved] = useState(false);
  const [patientPhone, setPatientPhone] = useState('');
  const [patientNotified, setPatientNotified] = useState(false);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    let active = true;
    void findPatientPhone(patientName).then((phone) => {
      if (active && phone) setPatientPhone(phone);
    });
    return () => {
      active = false;
    };
  }, [patientName]);

  const redTriggers = result.triggers.filter((t) => t.level === 'red');
  const displayName = patientName.trim() || 'patient';
  const spokenWarning = SPOKEN_LINES[lang].danger;
  const triggerLabels = redTriggers.map((t) => t.label[uiLang] || t.label.en);
  const anmSlip = buildAnmAlertSlip({
    patientName: displayName,
    reasons: triggerLabels,
    symptomsSummary,
  });
  const patientAlertText = buildPatientAlertMessage({
    patientName: displayName,
    reasons: triggerLabels,
    level: 'red',
    lang,
  });

  const handleNotifyPatient = async () => {
    await sendPatientInAppNotification({
      patientName: displayName,
      phone: patientPhone,
      reasons: triggerLabels,
      level: 'red',
      lang,
      channel: 'in-app',
    });
    setPatientNotified(true);
    notifyInAppAlertChanged();
  };

  const handleCreateReferral = async () => {
    if (referralSaved) return;
    const referral: Referral = {
      id: uid(),
      person_id: patientName || 'voice_visit',
      visit_id: visitId || uid(),
      facility: 'Nearest Health Centre / PHC',
      reason: redTriggers.map((t) => t.label.en).join(', ') || 'Danger sign flagged',
      status: 'Pending',
      history: [{ at: Date.now(), status: 'Pending' }],
    };
    await put('referrals', referral);
    notifyInAppAlertChanged();
    setReferralSaved(true);
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-labelledby="sahayak-danger-title"
      className="fixed inset-0 z-50 bg-danger text-white overflow-y-auto flex flex-col justify-between p-5 animate-sheet-enter"
    >
      <div className="max-w-[480px] md:max-w-[720px] w-full mx-auto space-y-5 pt-4">
        <div className="flex flex-col items-center text-center gap-3">
          <span aria-hidden="true" className="text-white">
            <Icon name="alert" size={64} strokeWidth={2} />
          </span>
          <h1
            id="sahayak-danger-title"
            ref={headingRef}
            tabIndex={-1}
            className="t-headline text-white outline-none"
          >
            Danger sign
          </h1>
          <p className="t-display text-white">
            {lang === 'en'
              ? `Send ${displayName} to the health centre now`
              : spokenWarning}
          </p>
          {lang === 'en' ? null : (
            <p className="t-body text-white/90">
              Send {displayName} to the health centre now
            </p>
          )}
        </div>

        {/* White card with fixed dark charcoal text (remains sharp in both light and dark modes) */}
        <div className="keep-light-surface bg-white text-[#1D1C1B] rounded-lg p-5 space-y-2">
          {redTriggers.length > 0 ? (
            <ul className="space-y-2">
              {redTriggers.map((t) => (
                <li key={t.id} className="t-title-md text-[#1D1C1B]">
                  {t.label[uiLang] || t.label.en}
                </li>
              ))}
            </ul>
          ) : (
            <p className="t-title-md text-[#1D1C1B]">Danger sign flagged</p>
          )}
          {symptomsSummary && (
            <p className="t-body text-[#484645] pt-2 border-t border-[#1D1C1B]/10">
              {symptomsSummary}
            </p>
          )}
        </div>
      </div>

      <div className="max-w-[480px] md:max-w-[720px] w-full mx-auto space-y-3 pt-6 pb-4">
        <a
          href="tel:108"
          className="keep-light-surface w-full min-h-[64px] rounded-md bg-white text-[#1D1C1B] px-6 inline-flex items-center justify-center gap-2.5 t-body font-semibold focus-on-dark transition-transform duration-120 active:scale-[0.98]"
        >
          <Icon name="phone" size={22} strokeWidth={2.1} />
          <span>Call 108</span>
        </a>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={buildAnmWhatsAppUrl(anmSlip)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[54px] rounded-md border-[1.5px] border-white text-white px-4 inline-flex items-center justify-center gap-2 text-[14px] font-semibold hover:bg-white/10 transition-colors"
          >
            <Icon name="chat" size={18} />
            <span>Alert ANM (WhatsApp)</span>
          </a>
          <a
            href={buildAnmSmsUrl(anmSlip)}
            className="min-h-[54px] rounded-md border-[1.5px] border-white text-white px-4 inline-flex items-center justify-center gap-2 text-[14px] font-semibold hover:bg-white/10 transition-colors"
          >
            <Icon name="send" size={18} />
            <span>Alert ANM (SMS)</span>
          </a>
        </div>

        <Button
          variant="whiteOutline"
          size="lg"
          icon="fileText"
          fullWidth
          disabled={referralSaved}
          onClick={() => void handleCreateReferral()}
        >
          {referralSaved ? 'In-app ANM alert & referral saved' : 'Send in-app ANM alert & referral'}
        </Button>

        <div className="rounded-md border border-white/40 bg-white/10 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-white">
              Notify {displayName} directly
            </span>
            <input
              type="tel"
              value={patientPhone}
              onChange={(e) => setPatientPhone(e.target.value)}
              placeholder="Patient phone (optional)"
              aria-label="Patient phone number"
              className="w-44 rounded px-2.5 py-1 text-[13px] bg-white text-[#1D1C1B] placeholder:text-[#484645]"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void handleNotifyPatient()}
              className="min-h-[44px] rounded-md bg-white text-[#1D1C1B] px-2 text-[13px] font-bold hover:opacity-90 transition-opacity"
            >
              {patientNotified ? 'Notified ✓' : 'In-App Alert'}
            </button>
            <a
              href={buildPatientWhatsAppUrl(patientAlertText, patientPhone)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void handleNotifyPatient()}
              className="min-h-[44px] rounded-md border border-white text-white px-2 inline-flex items-center justify-center text-[13px] font-semibold hover:bg-white/10"
            >
              WhatsApp
            </a>
            <a
              href={buildPatientSmsUrl(patientAlertText, patientPhone)}
              onClick={() => void handleNotifyPatient()}
              className="min-h-[44px] rounded-md border border-white text-white px-2 inline-flex items-center justify-center text-[13px] font-semibold hover:bg-white/10"
            >
              SMS
            </a>
          </div>
        </div>

        <p className="text-[13px] leading-[18px] text-white/90 text-center pt-1">
          I flag danger signs. I do not give treatment advice.
        </p>

        {showContinue && (
          <Button
            variant="ghost"
            size="md"
            fullWidth
            onClick={onClose}
            className="underline hover:bg-white/10"
          >
            Continue
          </Button>
        )}
      </div>
    </div>
  );
}
