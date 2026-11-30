import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { all, type Person } from '../db';
import type { VoiceLang } from '../voice/langs';
import { buildAnmSmsUrl, buildAnmWhatsAppUrl } from './anmAlert';

export type PatientNotificationRecord = {
  id: string;
  patientName: string;
  phone?: string;
  level: 'red' | 'amber';
  message: string;
  channel: 'in-app' | 'whatsapp' | 'sms';
  sentAt: string;
};

const STORAGE_KEY = 'sahayak_patient_notifications';

export function buildPatientAlertMessage(params: {
  patientName: string;
  reasons: string[];
  level: 'red' | 'amber';
  lang?: VoiceLang;
  bp?: string;
}): string {
  const name = params.patientName.trim() || 'Patient';
  const reasons = params.reasons.map((r) => r.trim()).filter(Boolean);
  const reasonText = reasons.length > 0 ? reasons.join(', ') : 'Urgent health check needed';
  const bpNote = params.bp?.trim() ? ` (BP ${params.bp.trim()})` : '';
  const lang = params.lang || 'en';

  if (lang === 'hi') {
    return params.level === 'red'
      ? `${name} जी, जांच में खतरे के संकेत (${reasonText}${bpNote}) मिले हैं। कृपया आज ही नज़दीकी PHC/अस्पताल जाएँ या आपातकाल में 108 पर कॉल करें।`
      : `${name} जी, जांच में सावधानी के संकेत (${reasonText}${bpNote}) हैं। तबीयत बिगड़ने पर तुरंत PHC जाएँ।`;
  }
  if (lang === 'mr') {
    return params.level === 'red'
      ? `${name}, तपासणीत धोक्याची लक्षणे (${reasonText}${bpNote}) आढळली आहेत. कृपया आजच जवळच्या PHC/रुग्णालयात जा किंवा 108 वर कॉल करा.`
      : `${name}, तपासणीत काळजीची लक्षणे (${reasonText}${bpNote}) आहेत. त्रास वाढल्यास त्वरित PHC ला भेटा.`;
  }
  if (lang === 'ta') {
    return params.level === 'red'
      ? `${name}, பரிசோதனையில் அபாய அறிகுறிகள் (${reasonText}${bpNote}) உள்ளன. உடனே அருகிலுள்ள PHC/மருத்துவமனைக்குச் செல்லவும் அல்லது 108-ஐ அழைக்கவும்.`
      : `${name}, பரிசோதனையில் எச்சரிக்கை அறிகுறிகள் (${reasonText}${bpNote}) உள்ளன. உடல்நிலை மோசமானால் உடனே PHC செல்லவும்.`;
  }
  if (lang === 'te') {
    return params.level === 'red'
      ? `${name} గారు, పరీక్షలో ప్రమాద సంకేతాలు (${reasonText}${bpNote}) కనిపించాయి. దయచేసి ఈ రోజే దగ్గరి PHC/ఆసుపత్రికి వెళ్లండి లేదా 108 కి కాల్ చేయండి.`
      : `${name} గారు, పరీక్షలో జాగ్రత్త సంకేతాలు (${reasonText}${bpNote}) ఉన్నాయి. ఆరోగ్యం బాగాలేకపోతే వెంటనే PHC కి వెళ్లండి.`;
  }

  return params.level === 'red'
    ? `${name}, urgent danger sign(s) detected (${reasonText}${bpNote}). Please visit the nearest PHC/hospital today or call 108 if needed.`
    : `${name}, warning sign(s) noted (${reasonText}${bpNote}). Please monitor closely and visit the PHC if symptoms worsen.`;
}

export async function findPatientPhone(patientName: string): Promise<string | undefined> {
  const target = patientName.trim().toLowerCase();
  if (!target) return undefined;
  try {
    const persons = await all<Person>('persons');
    const match = persons.find((p) => p.name.trim().toLowerCase() === target && p.phone?.trim());
    return match?.phone?.trim() || undefined;
  } catch {
    return undefined;
  }
}

export async function loadPatientNotifications(): Promise<PatientNotificationRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function savePatientNotification(record: PatientNotificationRecord): Promise<void> {
  try {
    const existing = await loadPatientNotifications();
    const next = [record, ...existing].slice(0, 50);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export async function sendPatientInAppNotification(params: {
  patientName: string;
  phone?: string;
  reasons: string[];
  level: 'red' | 'amber';
  lang?: VoiceLang;
  bp?: string;
  channel?: 'in-app' | 'whatsapp' | 'sms';
}): Promise<{ ok: boolean; message: string; browserNotified: boolean }> {
  const message = buildPatientAlertMessage(params);
  const record: PatientNotificationRecord = {
    id: `pn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    patientName: params.patientName.trim() || 'Patient',
    phone: params.phone?.trim() || undefined,
    level: params.level,
    message,
    channel: params.channel || 'in-app',
    sentAt: new Date().toISOString(),
  };
  await savePatientNotification(record);

  let browserNotified = false;
  const title =
    params.level === 'red'
      ? `Urgent Patient Alert: ${record.patientName}`
      : `Patient Warning: ${record.patientName}`;

  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      let perm = window.Notification.permission;
      if (perm === 'default' && typeof window.Notification.requestPermission === 'function') {
        perm = await window.Notification.requestPermission();
      }
      if (perm === 'granted') {
        new window.Notification(title, { body: message });
        browserNotified = true;
      }
    } catch {
      // Ignore Notification API restrictions
    }
  } else if (Platform.OS !== 'web') {
    Alert.alert(title, message);
  }

  return { ok: true, message, browserNotified };
}

export function buildPatientWhatsAppUrl(message: string, phone?: string): string {
  return buildAnmWhatsAppUrl(message, phone);
}

export function buildPatientSmsUrl(message: string, phone?: string): string {
  return buildAnmSmsUrl(message, phone);
}
