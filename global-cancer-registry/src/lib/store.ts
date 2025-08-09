import { v4 as uuidv4 } from "uuid";
import { create } from "zustand";
import type {
  DoctorProfile,
  ExpertProfile,
  PatientCase,
  Treatment,
  AnalyticsSummary,
} from "../lib/types";

// ------- In-memory server datastore (simulated) -------

const seedDoctors: DoctorProfile[] = [
  {
    medicalId: "MD-12345",
    firstName: "Aisha",
    lastName: "Rahman",
    email: "aisha.rahman@example.org",
    hospital: "Global Oncology Center",
    region: "United Kingdom",
    specialty: "Hematology-Oncology",
  },
  {
    medicalId: "MD-67890",
    firstName: "Miguel",
    lastName: "Santos",
    email: "miguel.santos@example.org",
    hospital: "São Paulo Cancer Institute",
    region: "Brazil",
    specialty: "Hematology-Oncology",
  },
];

const seedExperts: ExpertProfile[] = [
  {
    ...seedDoctors[0],
    yearsExperience: 14,
    focusSubtypes: ["Hodgkin lymphoma", "Non-Hodgkin lymphoma"],
  },
  {
    ...seedDoctors[1],
    yearsExperience: 18,
    focusSubtypes: ["Non-Hodgkin lymphoma"],
  },
];

const today = new Date();
const iso = (d: Date) => d.toISOString();

function daysAgo(n: number) {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return d;
}

const seedCases: PatientCase[] = [
  {
    patientId: uuidv4(),
    ageRange: "40-49",
    sex: "female",
    cancerSubtype: "Hodgkin lymphoma",
    genomicVariants: ["BRAF:V600E", "TP53:p.R248Q"],
    treatments: [
      {
        drugName: "ABVD",
        startDate: iso(daysAgo(180)),
        endDate: iso(daysAgo(120)),
        outcome: "response",
      },
      {
        drugName: "Brentuximab vedotin",
        startDate: iso(daysAgo(90)),
        endDate: iso(daysAgo(30)),
        outcome: "stable",
      },
    ],
    resistanceFlags: false,
    outcomeText: "Partial response with stable disease over last 3 months.",
    admissionDates: [iso(daysAgo(200)), iso(daysAgo(95)), iso(daysAgo(35))],
    charts: [
      {
        label: "LDH",
        values: [60, 45, 38, 32, 30].map((v, i) => ({
          date: iso(daysAgo(180 - i * 30)),
          metric: v,
        })),
      },
    ],
    region: "United Kingdom",
    doctor: { email: seedDoctors[0].email, hospital: seedDoctors[0].hospital },
    createdAt: iso(daysAgo(180)),
  },
  {
    patientId: uuidv4(),
    ageRange: "60-69",
    sex: "male",
    cancerSubtype: "Non-Hodgkin lymphoma",
    genomicVariants: ["MYD88:L265P", "CD79B:Y196"],
    treatments: [
      {
        drugName: "R-CHOP",
        startDate: iso(daysAgo(300)),
        endDate: iso(daysAgo(210)),
        outcome: "response",
      },
      {
        drugName: "Ibrutinib",
        startDate: iso(daysAgo(180)),
        endDate: iso(daysAgo(30)),
        outcome: "progression",
      },
    ],
    resistanceFlags: true,
    outcomeText: "Progression after BTK inhibitor; considering CAR-T.",
    admissionDates: [iso(daysAgo(320)), iso(daysAgo(190)), iso(daysAgo(40))],
    charts: [
      {
        label: "Tumor burden",
        values: [100, 60, 40, 55, 70].map((v, i) => ({
          date: iso(daysAgo(300 - i * 60)),
          metric: v,
        })),
      },
    ],
    region: "Brazil",
    doctor: { email: seedDoctors[1].email, hospital: seedDoctors[1].hospital },
    createdAt: iso(daysAgo(300)),
  },
];

const medicalIdToDoctor = new Map(seedDoctors.map((d) => [d.medicalId, d]));
const cases: PatientCase[] = [...seedCases];

export function verifyDoctor(
  medicalId: string,
  hospital: string,
  region: string,
  email?: string
): DoctorProfile | null {
  // Simulated check against a directory like IQVIA OneKey
  const doctor = medicalIdToDoctor.get(medicalId);
  if (!doctor) return null;
  if (
    doctor.hospital.toLowerCase() !== hospital.toLowerCase() ||
    doctor.region.toLowerCase() !== region.toLowerCase()
  ) {
    return null;
  }
  return { ...doctor, email: email || doctor.email };
}

export function addCase(newCase: Omit<PatientCase, "patientId" | "createdAt">) {
  const created: PatientCase = {
    ...newCase,
    patientId: uuidv4(),
    createdAt: new Date().toISOString(),
  };
  cases.unshift(created);
  return created;
}

export function listCases() {
  return cases;
}

export function searchCases(params: {
  subtype?: PatientCase["cancerSubtype"];
  genomicMarker?: string;
  region?: string;
  ageRange?: PatientCase["ageRange"];
}) {
  return cases.filter((c) => {
    if (params.subtype && c.cancerSubtype !== params.subtype) return false;
    if (params.genomicMarker && !c.genomicVariants.some((v) => v.includes(params.genomicMarker!)))
      return false;
    if (params.region && c.region !== params.region) return false;
    if (params.ageRange && c.ageRange !== params.ageRange) return false;
    return true;
  });
}

export function listExperts(): ExpertProfile[] {
  return seedExperts;
}

export function buildAnalytics(): AnalyticsSummary {
  const totalCases = cases.length;
  const bySubtypeMap = new Map<string, number>();
  const byRegionMap = new Map<string, number>();
  const outcomesMap = new Map<string, number>();

  for (const c of cases) {
    bySubtypeMap.set(c.cancerSubtype, (bySubtypeMap.get(c.cancerSubtype) || 0) + 1);
    byRegionMap.set(c.region, (byRegionMap.get(c.region) || 0) + 1);
    for (const t of c.treatments) {
      outcomesMap.set(t.outcome, (outcomesMap.get(t.outcome) || 0) + 1);
    }
  }

  // recent chronology by week (last 10 weeks)
  const chronology: Array<{ date: string; cases: number }> = [];
  for (let i = 9; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i * 7);
    const start = new Date(d);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 7);

    const count = cases.filter((c) => {
      const created = new Date(c.createdAt).getTime();
      return created >= start.getTime() && created < end.getTime();
    }).length;

    chronology.push({ date: start.toISOString().slice(0, 10), cases: count });
  }

  return {
    totalCases,
    bySubtype: Array.from(bySubtypeMap, ([subtype, count]) => ({ subtype: subtype as "Hodgkin lymphoma" | "Non-Hodgkin lymphoma", count })),
    byRegion: Array.from(byRegionMap, ([region, count]) => ({ region, count })),
    outcomes: Array.from(outcomesMap, ([outcome, count]) => ({ outcome: outcome as Treatment["outcome"], count })),
    recentChronology: chronology,
  };
}

// ------- Client-side session (zustand) -------

type SessionState = {
  sessionToken: string | null;
  doctor: DoctorProfile | null;
  setSession: (token: string, doctor: DoctorProfile) => void;
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  sessionToken: null,
  doctor: null,
  setSession: (token, doctor) => set({ sessionToken: token, doctor }),
  clearSession: () => set({ sessionToken: null, doctor: null }),
}));