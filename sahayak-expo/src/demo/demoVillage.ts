import { all, put, type Household, type Immunisation, type Person, type Referral, type Visit } from '../db';

const VILLAGE = 'Rampur (demo)';
export const DEMO_HOUSEHOLD_IDS = Array.from({ length: 12 }, (_, i) => `H${i + 1}`);

type SeedPerson = {
  seedId: string;
  hh: string;
  name: string;
  category: 'pregnant' | 'mother' | 'newborn' | 'child' | 'other';
  weeksPregnant?: number;
  ageDays?: number;
  ageMonths?: number;
  birthWeightG?: number;
  ageYears?: number;
  phone?: string;
  address?: string;
  gpa?: [number, number, number];
};

const SEED_PERSONS: SeedPerson[] = [
  { seedId: 'P_lakshmi', hh: 'H1', name: 'Lakshmi Devi', category: 'pregnant', weeksPregnant: 32, ageYears: 24,
    phone: '9000000101', address: 'House 1-24, Ward 1, near Hanuman temple, Rampur', gpa: [2, 1, 0] },
  { seedId: 'P_sita', hh: 'H2', name: 'Sita Kumari', category: 'pregnant', weeksPregnant: 24, ageYears: 21,
    phone: '9000000102', address: 'House 2-07, Ward 2, school road, Rampur', gpa: [1, 0, 0] },
  { seedId: 'P_anitha', hh: 'H3', name: 'Anitha', category: 'pregnant', weeksPregnant: 12, ageYears: 29,
    phone: '9000000103', address: 'House 3-15, Ward 2, beside water tank, Rampur', gpa: [3, 1, 1] },
  { seedId: 'N_lakshmi', hh: 'H1', name: 'Baby of Lakshmi', category: 'newborn', ageDays: 7, birthWeightG: 2900,
    phone: '9000000101', address: 'House 1-24, Ward 1, near Hanuman temple, Rampur' },
  { seedId: 'N_sita', hh: 'H2', name: 'Baby of Sita', category: 'newborn', ageDays: 20, birthWeightG: 2600,
    phone: '9000000102', address: 'House 2-07, Ward 2, school road, Rampur' },
  { seedId: 'C_ravi', hh: 'H4', name: 'Ravi', category: 'child', ageMonths: 9,
    phone: '9000000104', address: 'House 4-03, Ward 3, market street, Rampur' },
  { seedId: 'C_priya', hh: 'H4', name: 'Priya', category: 'child', ageMonths: 18,
    phone: '9000000104', address: 'House 4-03, Ward 3, market street, Rampur' },
  { seedId: 'C_kiran', hh: 'H5', name: 'Kiran', category: 'child', ageMonths: 30,
    phone: '9000000105', address: 'House 5-11, Ward 3, panchayat office lane, Rampur' },
  { seedId: 'C_manoj', hh: 'H5', name: 'Manoj', category: 'child', ageMonths: 48,
    phone: '9000000105', address: 'House 5-11, Ward 3, panchayat office lane, Rampur' },
  { seedId: 'M_padma', hh: 'H6', name: 'Padma', category: 'mother', ageMonths: 3, ageYears: 26,
    phone: '9000000106', address: 'House 6-02, Ward 4, canal road, Rampur', gpa: [2, 2, 0] },
  { seedId: 'O_raju', hh: 'H6', name: 'Raju', category: 'other', ageYears: 40,
    phone: '9000000107', address: 'House 6-02, Ward 4, canal road, Rampur' },
  { seedId: 'O_saroja', hh: 'H7', name: 'Saroja', category: 'other', ageYears: 60,
    phone: '9000000108', address: 'House 7-19, Ward 4, near ration shop, Rampur' },
];

function isoOffset({ days = 0, weeks = 0, months = 0 }: { days?: number; weeks?: number; months?: number }) {
  const d = new Date();
  d.setDate(d.getDate() - (days + weeks * 7 + months * 30));
  return d.toISOString().slice(0, 10);
}

function buildPerson(seed: SeedPerson): Person {
  const id = `demo_${seed.seedId}`;
  const base: Person = {
    id,
    household_id: seed.hh,
    name: seed.name,
    sex: ['Raju', 'Ravi', 'Kiran', 'Manoj'].includes(seed.name) ? 'M' : 'F',
    category: seed.category,
    phone: seed.phone,
    address: seed.address,
  };

  if (seed.ageYears != null) {
    const d = new Date();
    d.setFullYear(d.getFullYear() - seed.ageYears);
    d.setMonth(2, 15);
    base.dob = d.toISOString().slice(0, 10);
  }
  if (seed.gpa) {
    [base.gravida, base.para, base.abortus] = seed.gpa;
  }
  if (seed.category === 'pregnant' && seed.weeksPregnant != null) {
    const lmpDate = new Date();
    lmpDate.setDate(lmpDate.getDate() - seed.weeksPregnant * 7);
    const eddDate = new Date(lmpDate);
    eddDate.setDate(eddDate.getDate() + 280);
    base.lmp = lmpDate.toISOString().slice(0, 10);
    base.edd = eddDate.toISOString().slice(0, 10);
  }
  if (seed.category === 'newborn' && seed.ageDays != null) {
    base.dob = isoOffset({ days: seed.ageDays });
    base.delivery_date = base.dob;
    base.birth_weight_g = seed.birthWeightG;
  }
  if (seed.category === 'mother' && seed.ageMonths != null) {
    base.delivery_date = isoOffset({ months: seed.ageMonths });
  }
  if (seed.category === 'child' && seed.ageMonths != null) {
    base.dob = isoOffset({ months: seed.ageMonths });
  }
  return base;
}

export async function loadDemoVillage(): Promise<void> {
  for (let i = 0; i < DEMO_HOUSEHOLD_IDS.length; i++) {
    const hh: Household = {
      id: DEMO_HOUSEHOLD_IDS[i],
      village: VILLAGE,
      head_name: `Head ${i + 1}`,
      created_at: Date.now(),
    };
    await put('households', hh);
  }

  const persons: Person[] = SEED_PERSONS.map(buildPerson);
  for (const p of persons) await put('persons', p);

  const lakshmi = persons.find((p) => p.id === 'demo_P_lakshmi')!;
  const historical: Visit = {
    id: 'demo_visit_lakshmi_1',
    person_id: lakshmi.id,
    type: 'anc',
    date: isoOffset({ days: 5 }),
    transcript: 'ముఖం కొద్దిగా వాచింది, బీపీ 138/86.',
    extraction: {
      visit_type: 'anc',
      patient_name: 'Lakshmi Devi',
      age_or_pregnancy_month: '30 weeks pregnant',
      is_pregnant: true,
      vitals: { bp_systolic: 138, bp_diastolic: 86 },
      symptoms: ['swelling_face_hands'],
      other_symptoms: [],
      medicines_given: [],
      next_visit: '',
      observations: {},
      services: {},
      missing_checks: [],
      confidence: { bp: 0.9 },
      unclear: [],
      summary_en: '30 weeks pregnant, mild facial swelling, BP 138/86.',
    },
    alert_level: 'amber',
    triggers: [
      {
        id: 'anc_swelling_only',
        level: 'amber',
        label: {
          en: 'Swelling of face or hands',
          hi: 'चेहरे या हाथों में सूजन',
          te: 'ముఖం లేదా చేతుల్లో వాపు',
        },
        reason: {
          en: 'Watch for pre-eclampsia. Recheck BP in 1-3 days.',
          hi: 'प्री-एक्लेम्पसिया के लिए निगरानी रखें।',
          te: 'ప్రీ-ఎక్లంప్సియా కోసం గమనించండి.',
        },
        source: 'MoHFW MCP Card',
      },
    ],
    confirmed_by_asha: true,
    created_offline: false,
  };
  await put('visits', historical);

  const sita = persons.find((p) => p.id === 'demo_P_sita')!;
  const overdueRef: Referral = {
    id: 'demo_ref_sita_1',
    person_id: sita.id,
    visit_id: historical.id,
    facility: 'PHC Rampur',
    reason: 'Referred for high BP 3 days ago, not yet confirmed at facility.',
    status: 'Pending',
    history: [{ at: Date.now() - 3 * 86400000, status: 'Pending' }],
  };
  await put('referrals', overdueRef);

  const ravi = persons.find((p) => p.id === 'demo_C_ravi')!;
  const priya = persons.find((p) => p.id === 'demo_C_priya')!;

  const imm1: Immunisation = {
    id: 'demo_imm_ravi_1',
    person_id: ravi.id,
    vaccine: 'Measles-1 + PCV-Booster + Vit-A(1)',
    due_date: isoOffset({ days: -2 }),
  };
  const imm2: Immunisation = {
    id: 'demo_imm_priya_1',
    person_id: priya.id,
    vaccine: 'DPT-Booster-1 + Measles-2 + Vit-A(2)',
    due_date: isoOffset({ days: 5 }),
  };
  await put('immunisations', imm1);
  await put('immunisations', imm2);
}

export async function ensureInitialDemoVillage(): Promise<void> {
  const existing = await all<Person>('persons');
  if (existing.length === 0) {
    await loadDemoVillage();
  }
}

export async function isDemoLoaded(): Promise<boolean> {
  const persons = await all<Person>('persons');
  return persons.some((p) => p.id.startsWith('demo_'));
}
