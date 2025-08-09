export type Sex = "male" | "female" | "other";

export type AgeRange =
  | "0-9"
  | "10-19"
  | "20-29"
  | "30-39"
  | "40-49"
  | "50-59"
  | "60-69"
  | "70-79"
  | "80+";

export interface Treatment {
  drugName: string;
  startDate: string; // ISO string
  endDate?: string; // ISO string
  outcome: "response" | "stable" | "progression";
}

export interface PatientCase {
  patientId: string; // UUID
  ageRange: AgeRange;
  sex: Sex;
  cancerSubtype: "Hodgkin lymphoma" | "Non-Hodgkin lymphoma";
  genomicVariants: string[]; // list of variant IDs or HGVS strings
  treatments: Treatment[];
  resistanceFlags: boolean;
  outcomeText?: string;
  admissionDates: string[]; // ISO dates for key admissions
  charts?: {
    label: string;
    values: Array<{ date: string; metric: number }>;
  }[];
  region: string; // country or region string
  doctor: {
    email?: string;
    hospital: string;
    clinic?: string;
  };
  createdAt: string; // ISO
}

export interface DoctorProfile {
  medicalId: string;
  firstName: string;
  lastName: string;
  email?: string;
  hospital: string;
  region: string; // e.g., country/continent
  specialty: string;
}

export interface ExpertProfile extends DoctorProfile {
  yearsExperience: number;
  focusSubtypes: Array<PatientCase["cancerSubtype"]>;
}

export interface LoginRequestBody {
  medicalId: string;
  hospital: string;
  region: string;
  email?: string;
  passwordOrCode?: string;
}

export interface LoginResponse {
  ok: boolean;
  message?: string;
  sessionToken?: string;
  doctor?: DoctorProfile;
}

export type CreateCaseRequestBody = Omit<PatientCase, "patientId" | "createdAt">;

export interface SearchQuery {
  subtype?: PatientCase["cancerSubtype"];
  genomicMarker?: string;
  region?: string;
  ageRange?: AgeRange;
  treatmentPhase?: "induction" | "consolidation" | "maintenance" | "relapse";
}

export interface AnalyticsSummary {
  totalCases: number;
  bySubtype: Array<{ subtype: PatientCase["cancerSubtype"]; count: number }>;
  byRegion: Array<{ region: string; count: number }>;
  outcomes: Array<{ outcome: Treatment["outcome"]; count: number }>;
  recentChronology: Array<{ date: string; cases: number }>;
}