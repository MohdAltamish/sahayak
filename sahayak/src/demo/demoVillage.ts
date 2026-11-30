// ------------------------------------------------------------------
// Demo village loader. Populates IndexedDB with a clean, fictional
// village ("Rampur") so the app can be demonstrated immediately.
//
// Re-importing clears prior `demo_*` records and replaces them
// cleanly with zero duplicates.
// ------------------------------------------------------------------

import { all, put, remove, type Household, type Person, type Visit, type Referral, type Immunisation } from '../db';

const VILLAGE = 'Rampur (Demo)';

type SeedHousehold = {
  id: string;
  head_name: string;
};

const SEED_HOUSEHOLDS: SeedHousehold[] = [
  { id: 'demo_H1', head_name: 'Ramesh & Lakshmi Devi' },
  { id: 'demo_H2', head_name: 'Suresh & Sita Kumari' },
  { id: 'demo_H3', head_name: 'Anitha Reddy' },
  { id: 'demo_H4', head_name: 'Mahesh Kumar' },
  { id: 'demo_H5', head_name: 'Padma & Raju Naidu' },
  { id: 'demo_H6', head_name: 'Saroja Bai' },
];

export const DEMO_HOUSEHOLD_IDS = SEED_HOUSEHOLDS.map((h) => h.id);

type SeedPerson = {
  seedId: string;
  hh: string;
  name: string;
  sex: 'F' | 'M';
  category: 'pregnant' | 'mother' | 'newborn' | 'child' | 'other';
  ageYears?: number;
  weeksPregnant?: number;
  ageDays?: number;
  ageMonths?: number;
  postpartumMonths?: number;
  birthWeightG?: number;
  phone: string;
  address: string;
  gpa?: [number, number, number];
};

const SEED_PERSONS: SeedPerson[] = [
  // ---------- Pregnant Women ----------
  {
    seedId: 'P_lakshmi',
    hh: 'demo_H1',
    name: 'Lakshmi Devi',
    sex: 'F',
    category: 'pregnant',
    weeksPregnant: 32,
    ageYears: 24,
    phone: '9876500101',
    address: 'House 1-24, Ward 1, Rampur',
    gpa: [2, 1, 0],
  },
  {
    seedId: 'P_sita',
    hh: 'demo_H2',
    name: 'Sita Kumari',
    sex: 'F',
    category: 'pregnant',
    weeksPregnant: 24,
    ageYears: 22,
    phone: '9876500102',
    address: 'House 2-07, Ward 2, Rampur',
    gpa: [1, 0, 0],
  },
  {
    seedId: 'P_anitha',
    hh: 'demo_H3',
    name: 'Anitha Reddy',
    sex: 'F',
    category: 'pregnant',
    weeksPregnant: 12,
    ageYears: 28,
    phone: '9876500103',
    address: 'House 3-15, Ward 2, Rampur',
    gpa: [3, 1, 1],
  },

  // ---------- Newborns ----------
  {
    seedId: 'N_lakshmi',
    hh: 'demo_H1',
    name: 'Aarav (Baby of Lakshmi)',
    sex: 'M',
    category: 'newborn',
    ageDays: 7,
    birthWeightG: 2900,
    phone: '9876500101',
    address: 'House 1-24, Ward 1, Rampur',
  },
  {
    seedId: 'N_sita',
    hh: 'demo_H2',
    name: 'Diya (Baby of Sita)',
    sex: 'F',
    category: 'newborn',
    ageDays: 20,
    birthWeightG: 2650,
    phone: '9876500102',
    address: 'House 2-07, Ward 2, Rampur',
  },

  // ---------- Children ----------
  {
    seedId: 'C_ravi',
    hh: 'demo_H4',
    name: 'Ravi Kumar',
    sex: 'M',
    category: 'child',
    ageMonths: 9,
    phone: '9876500104',
    address: 'House 4-03, Ward 3, Rampur',
  },
  {
    seedId: 'C_priya',
    hh: 'demo_H4',
    name: 'Priya Sharma',
    sex: 'F',
    category: 'child',
    ageMonths: 18,
    phone: '9876500104',
    address: 'House 4-03, Ward 3, Rampur',
  },
  {
    seedId: 'C_kiran',
    hh: 'demo_H5',
    name: 'Kiran Verma',
    sex: 'M',
    category: 'child',
    ageMonths: 30,
    phone: '9876500105',
    address: 'House 5-11, Ward 3, Rampur',
  },

  // ---------- Postnatal Mother & Adults ----------
  {
    seedId: 'M_padma',
    hh: 'demo_H5',
    name: 'Padma Rao',
    sex: 'F',
    category: 'mother',
    ageYears: 26,
    postpartumMonths: 3,
    phone: '9876500105',
    address: 'House 5-11, Ward 3, Rampur',
    gpa: [2, 2, 0],
  },
  {
    seedId: 'O_raju',
    hh: 'demo_H5',
    name: 'Raju Naidu',
    sex: 'M',
    category: 'other',
    ageYears: 38,
    phone: '9876500106',
    address: 'House 5-11, Ward 3, Rampur',
  },
  {
    seedId: 'O_saroja',
    hh: 'demo_H6',
    name: 'Saroja Bai',
    sex: 'F',
    category: 'other',
    ageYears: 58,
    phone: '9876500107',
    address: 'House 6-19, Ward 4, Rampur',
  },
];

function isoOffset({ days = 0, weeks = 0, months = 0 }: { days?: number; weeks?: number; months?: number }) {
  const d = new Date();
  d.setDate(d.getDate() - (days + weeks * 7 + months * 30));
  return d.toISOString().slice(0, 10);
}

function buildPerson(seed: SeedPerson): Person {
  const base: Person = {
    id: `demo_${seed.seedId}`,
    household_id: seed.hh,
    name: seed.name,
    sex: seed.sex,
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

  if (seed.category === 'mother' && seed.postpartumMonths != null) {
    base.delivery_date = isoOffset({ months: seed.postpartumMonths });
  }

  if (seed.category === 'child' && seed.ageMonths != null) {
    base.dob = isoOffset({ months: seed.ageMonths });
  }

  return base;
}

async function clearPreviousDemoRecords(): Promise<void> {
  const stores = ['households', 'persons', 'visits', 'referrals', 'immunisations'] as const;
  for (const store of stores) {
    const rows = await all<{ id: string }>(store);
    for (const row of rows) {
      if (row.id.startsWith('demo_') || /^H\d+$/.test(row.id)) {
        await remove(store, row.id);
      }
    }
  }
}

export async function loadDemoVillage(): Promise<void> {
  await clearPreviousDemoRecords();

  // 1) Households
  for (const h of SEED_HOUSEHOLDS) {
    const hh: Household = {
      id: h.id,
      village: VILLAGE,
      head_name: h.head_name,
      created_at: Date.now(),
    };
    await put('households', hh);
  }

  // 2) Persons
  const persons: Person[] = SEED_PERSONS.map(buildPerson);
  for (const p of persons) await put('persons', p);

  // 3) One historical visit for Lakshmi Devi
  const lakshmi = persons.find((p) => p.id === 'demo_P_lakshmi')!;
  const historical: Visit = {
    id: 'demo_visit_lakshmi_1',
    person_id: lakshmi.id,
    type: 'anc',
    date: isoOffset({ days: 5 }),
    transcript: 'Lakshmi Devi, 30 weeks pregnant, mild facial swelling, BP 138/86.',
    extraction: {
      visit_type: 'anc',
      patient_name: 'Lakshmi Devi',
      age_or_pregnancy_month: '30 weeks pregnant',
      is_pregnant: true,
      vitals: { bp_systolic: 138, bp_diastolic: 86 },
      symptoms: ['swelling_face_hands'],
      other_symptoms: [],
      medicines_given: ['iron tablets'],
      next_visit: 'in 2 days',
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

  // 4) One pending referral for Sita Kumari
  const sita = persons.find((p) => p.id === 'demo_P_sita')!;
  const overdueRef: Referral = {
    id: 'demo_ref_sita_1',
    person_id: sita.id,
    visit_id: historical.id,
    facility: 'PHC Rampur',
    reason: 'High BP (144/92) follow-up — confirm PHC visit.',
    status: 'Pending',
    history: [{ at: Date.now() - 3 * 86400000, status: 'Pending' }],
  };
  await put('referrals', overdueRef);

  // 5) Immunisation schedule records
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

export async function isDemoLoaded(): Promise<boolean> {
  const persons = await all<Person>('persons');
  return persons.some((p) => p.id.startsWith('demo_'));
}
