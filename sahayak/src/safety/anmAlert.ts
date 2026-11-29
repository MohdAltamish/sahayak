// Shared ANM / Supervisor referral slip builder for 1-tap WhatsApp, SMS, and in-app escalation.

export type AnmAlertParams = {
  patientName: string;
  reasons: string[];
  symptomsSummary?: string;
  bp?: string;
  ashaName?: string;
  facility?: string;
  timestampIso?: string;
};

export function buildAnmAlertSlip(params: AnmAlertParams): string {
  const name = params.patientName.trim() || 'Patient';
  const reasons = params.reasons.map((r) => r.trim()).filter(Boolean);
  const when = (params.timestampIso || new Date().toISOString()).slice(0, 16).replace('T', ' ');
  const lines = [
    'URGENT SAHAYAK RED ALERT',
    `Patient: ${name}`,
    `Danger sign(s): ${reasons.length > 0 ? reasons.join(', ') : 'Urgent PHC referral advised'}`,
  ];

  if (params.bp?.trim()) lines.push(`BP: ${params.bp.trim()} mmHg`);
  if (params.symptomsSummary?.trim()) lines.push(`Notes: ${params.symptomsSummary.trim()}`);
  lines.push(`Facility: ${params.facility?.trim() || 'Nearest PHC / CHC'}`);
  if (params.ashaName?.trim()) lines.push(`ASHA: ${params.ashaName.trim()}`);
  lines.push(`Time: ${when}`);
  lines.push('Action: Same-day PHC evaluation / 108 transport if needed.');
  return lines.join('\n');
}

export function cleanPhoneForWa(raw?: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildAnmWhatsAppUrl(slip: string, phone?: string): string {
  const num = cleanPhoneForWa(phone);
  return `https://wa.me/${num}?text=${encodeURIComponent(slip)}`;
}

export function buildAnmSmsUrl(slip: string, phone?: string): string {
  const num = (phone || '').replace(/[^\d+]/g, '');
  return `sms:${num}?body=${encodeURIComponent(slip)}`;
}
