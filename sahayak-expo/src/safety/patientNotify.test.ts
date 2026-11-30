import {
  buildPatientAlertMessage,
  buildPatientSmsUrl,
  buildPatientWhatsAppUrl,
  loadPatientNotifications,
  sendPatientInAppNotification,
} from './patientNotify';

describe('patientNotify (expo)', () => {
  it('builds localized red and amber patient alert messages', () => {
    const hiRed = buildPatientAlertMessage({
      patientName: 'Sunita Devi',
      reasons: ['High BP'],
      level: 'red',
      lang: 'hi',
      bp: '150/100',
    });
    expect(hiRed).toContain('Sunita Devi');
    expect(hiRed).toContain('150/100');
    expect(hiRed).toContain('108');

    const enAmber = buildPatientAlertMessage({
      patientName: 'Kavita',
      reasons: ['mild fever'],
      level: 'amber',
      lang: 'en',
    });
    expect(enAmber).toContain('Kavita');
    expect(enAmber).toContain('warning');
  });

  it('builds direct WhatsApp and SMS URLs for the patient phone', () => {
    expect(buildPatientWhatsAppUrl('Please visit PHC', '9876543210')).toContain(
      'https://wa.me/919876543210?text=',
    );
    expect(buildPatientSmsUrl('Please visit PHC', '9876543210')).toContain(
      'sms:9876543210?body=',
    );
  });

  it('stores patient notification in AsyncStorage', async () => {
    const res = await sendPatientInAppNotification({
      patientName: 'Sunita Devi',
      phone: '9876543210',
      reasons: ['High BP'],
      level: 'red',
      lang: 'en',
    });
    expect(res.ok).toBe(true);
    const log = await loadPatientNotifications();
    expect(log.length).toBeGreaterThan(0);
    expect(log[0].patientName).toBe('Sunita Devi');
  });
});
