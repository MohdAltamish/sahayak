import { describe, it, expect } from 'vitest';
import { buildAnmolRchCsv } from './anmolExport';
import { buildAnmAlertSlip, buildAnmSmsUrl, buildAnmWhatsAppUrl } from '../safety/anmAlert';
import { emptyExtraction } from '../ai/schemas';

describe('ANMOL / RCH CSV export and ANM alert slip', () => {
  it('formats RCH headers, vitals, danger signs, and referral columns cleanly', () => {
    const ext = emptyExtraction('anc');
    ext.patient_name = 'Lakshmi Devi';
    ext.vitals = { bp_systolic: 150, bp_diastolic: 100, weight_kg: 56 };
    ext.medicines_given = ['IFA'];
    ext.next_visit = 'PHC tomorrow';

    const csv = buildAnmolRchCsv({
      village: 'Rampur',
      ashaName: 'Sunita',
      persons: [
        {
          id: 'P1',
          household_id: 'H1',
          name: 'Lakshmi Devi',
          sex: 'F',
          category: 'pregnant',
          lmp: '2026-01-01',
          edd: '2026-10-08',
          phone: '9000000101',
        },
      ],
      visits: [
        {
          id: 'V1',
          person_id: 'P1',
          type: 'anc',
          date: '2026-08-10',
          transcript: 'BP 150/100',
          extraction: ext,
          alert_level: 'red',
          triggers: [{ id: 'anc_high_bp', label: { en: 'High BP >= 140/90' } }],
          confirmed_by_asha: true,
          created_offline: true,
        },
      ],
      referrals: [
        {
          id: 'R1',
          person_id: 'P1',
          visit_id: 'V1',
          facility: 'PHC Rampur',
          reason: 'High BP',
          status: 'Pending',
          history: [{ at: 1000, status: 'Pending' }],
        },
      ],
    });

    expect(csv.startsWith('\uFEFF"RCH_Beneficiary_ID","Beneficiary_Name"')).toBe(true);
    expect(csv).toContain('"Lakshmi Devi"');
    expect(csv).toContain('"150/100"');
    expect(csv).toContain('"High BP >= 140/90"');
    expect(csv).toContain('"PHC Rampur"');
    expect(csv).toContain('"Pending"');
    expect(csv).toContain('"Sunita"');
  });

  it('builds ANM referral slip and WhatsApp/SMS links', () => {
    const slip = buildAnmAlertSlip({
      patientName: 'Lakshmi Devi',
      reasons: ['Severe pre-eclampsia', 'BP 150/100'],
      bp: '150/100',
      facility: 'PHC Rampur',
    });

    expect(slip).toContain('URGENT SAHAYAK RED ALERT');
    expect(slip).toContain('Patient: Lakshmi Devi');
    expect(slip).toContain('BP: 150/100 mmHg');

    const wa = buildAnmWhatsAppUrl(slip, '9000000101');
    const sms = buildAnmSmsUrl(slip, '9000000101');
    expect(wa).toContain('https://wa.me/919000000101?text=');
    expect(sms).toContain('sms:9000000101?body=');
  });
});
