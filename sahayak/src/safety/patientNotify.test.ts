import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  buildPatientAlertMessage,
  buildPatientSmsUrl,
  buildPatientWhatsAppUrl,
  loadPatientNotifications,
  sendPatientInAppNotification,
} from './patientNotify';

describe('patientNotify', () => {
  const origWindow = (globalThis as any).window;
  const storage = new Map<string, string>();
  const origLocalStorage = (globalThis as any).localStorage;

  beforeEach(() => {
    storage.clear();
    (globalThis as any).localStorage = {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
    };
  });

  afterEach(() => {
    (globalThis as any).window = origWindow;
    (globalThis as any).localStorage = origLocalStorage;
  });

  it('builds localized red and amber patient alert messages', () => {
    const hiRed = buildPatientAlertMessage({
      patientName: 'Sunita Devi',
      reasons: ['उच्च रक्तचाप'],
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
    const wa = buildPatientWhatsAppUrl('Please visit PHC', '9876543210');
    expect(wa).toContain('https://wa.me/919876543210?text=');
    const sms = buildPatientSmsUrl('Please visit PHC', '9876543210');
    expect(sms).toContain('sms:9876543210?body=');
  });

  it('logs in-app notification and fires browser Notification when granted', async () => {
    const notifSpy = vi.fn();
    class MockNotification {
      static permission = 'granted';
      static requestPermission = vi.fn(async () => 'granted');
      constructor(title: string, opts?: { body?: string }) {
        notifSpy(title, opts);
      }
    }
    (globalThis as any).window = { Notification: MockNotification };

    const res = await sendPatientInAppNotification({
      patientName: 'Sunita Devi',
      phone: '9876543210',
      reasons: ['High BP'],
      level: 'red',
      lang: 'en',
    });

    expect(res.ok).toBe(true);
    expect(res.browserNotified).toBe(true);
    expect(notifSpy).toHaveBeenCalledWith(
      'Urgent Patient Alert: Sunita Devi',
      expect.objectContaining({ body: expect.stringContaining('High BP') }),
    );
    const log = loadPatientNotifications();
    expect(log).toHaveLength(1);
    expect(log[0].patientName).toBe('Sunita Devi');
    expect(log[0].phone).toBe('9876543210');
  });
});
