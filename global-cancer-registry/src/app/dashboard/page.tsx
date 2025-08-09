"use client";

import { useEffect, useState } from "react";
import { useSessionStore } from "@/lib/store";
import type { PatientCase, Treatment } from "@/lib/types";
import { useForm } from "react-hook-form";
import Select from "react-select";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line, CartesianGrid } from "recharts";

type SubtypeOption = { label: string; value: PatientCase["cancerSubtype"] };
const subtypeOptions: SubtypeOption[] = [
  { label: "Hodgkin lymphoma", value: "Hodgkin lymphoma" },
  { label: "Non-Hodgkin lymphoma", value: "Non-Hodgkin lymphoma" },
];

const ageRanges = ["0-9","10-19","20-29","30-39","40-49","50-59","60-69","70-79","80+"].map((a)=>({label:a,value:a}))

export default function DashboardPage() {
  const { doctor } = useSessionStore();
  const [tab, setTab] = useState<"add" | "search" | "experts" | "analytics">("add");

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-indigo-100">
      <header className="px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white font-bold">GCR</div>
          <div>
            <p className="text-sky-900 font-semibold">Welcome Dr. {doctor?.lastName || "Verified"}</p>
            <p className="text-sky-700 text-sm">{doctor?.hospital} • {doctor?.region}</p>
          </div>
        </div>
        <nav className="flex items-center gap-3">
          <a href="/dashboard/notifications" className="rounded-lg bg-white text-sky-900 border border-sky-200 px-3 py-1.5 hover:bg-sky-50">Notifications</a>
          <a href="/dashboard/profile" className="rounded-lg bg-white text-sky-900 border border-sky-200 px-3 py-1.5 hover:bg-sky-50">Profile</a>
          <form action="/api/logout" method="post">
            <button className="rounded-lg bg-white text-sky-900 border border-sky-200 px-3 py-1.5 hover:bg-sky-50">Logout</button>
          </form>
        </nav>
      </header>

      <main className="px-6 pb-12 max-w-6xl mx-auto">
        <div className="flex gap-2 mb-4">
          {(["add","search","experts","analytics"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-full border ${tab===t?"bg-gradient-to-r from-sky-500 to-indigo-500 text-white border-transparent":"bg-white border-sky-200 text-sky-900"}`}
            >
              {t === "add" ? "Add New Case" : t === "search" ? "Search Cases" : t === "experts" ? "Connect with Experts" : "Analytics & Insights"}
            </button>
          ))}
        </div>

        {tab === "add" && <AddCaseCard />}
        {tab === "search" && <SearchCasesCard />}
        {tab === "experts" && <ExpertsCard />}
        {tab === "analytics" && <AnalyticsCard />}
      </main>
    </div>
  );
}

function AddCaseCard() {
  const { doctor } = useSessionStore();
  const { register, handleSubmit, reset } = useForm<{ ageRange: PatientCase["ageRange"]; sex:"male"|"female"|"other"; drugName?:string; resistance?:"true"|"false"; notes?:string; ldh?:number }>();
  const [subtype, setSubtype] = useState<{label:string; value: PatientCase["cancerSubtype"]}>(subtypeOptions[0] as {label:string; value: PatientCase["cancerSubtype"]});
  const [genomicsRaw, setGenomicsRaw] = useState("");
  const [outcome, setOutcome] = useState<Treatment["outcome"]>("response");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(values: { ageRange:string; sex:"male"|"female"|"other"; drugName?:string; resistance?:"true"|"false"; notes?:string; ldh?:number }) {
    setSaving(true);
    setMessage(null);
    const body: Omit<PatientCase, "patientId" | "createdAt"> = {
      ageRange: values.ageRange as PatientCase["ageRange"],
      sex: values.sex,
      cancerSubtype: subtype.value,
      genomicVariants: genomicsRaw.split(/[,\n]/).map((s)=>s.trim()).filter(Boolean),
      treatments: [
        {
          drugName: values.drugName || "Unknown",
          startDate: new Date().toISOString(),
          outcome,
        },
      ],
      resistanceFlags: values.resistance === "true",
      outcomeText: values.notes,
      admissionDates: [new Date().toISOString()],
      charts: [
        { label: "LDH", values: [{ date: new Date().toISOString(), metric: Number(values.ldh || 50) }] },
      ],
      region: doctor?.region || "",
      doctor: { email: doctor?.email, hospital: doctor?.hospital || "" },
    };

    const res = await fetch("/api/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setSaving(false);
    if (!res.ok) {
      setMessage("Failed to save case");
      return;
    }
    setMessage("Case saved");
    reset();
    setGenomicsRaw("");
  }

  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl border border-white/30 shadow p-6">
      <h2 className="text-xl font-semibold text-sky-900 mb-4">Upload New Patient Case</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-sky-900">Age Range</label>
          <select className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" {...register("ageRange", { required: true })}>
            {ageRanges.map((a)=> (<option key={a.value} value={a.value}>{a.label}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-sky-900">Sex</label>
          <select className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" {...register("sex", { required: true })}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-sky-900">Cancer Subtype</label>
          <Select value={subtype} onChange={(v)=> { if (v) setSubtype(v as {label:string; value: PatientCase["cancerSubtype"]}); }} options={subtypeOptions} classNamePrefix="select" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-sky-900">Genomic Data (comma or newline separated variants)</label>
          <textarea className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" rows={3} value={genomicsRaw} onChange={(e)=> setGenomicsRaw(e.target.value)} placeholder="e.g., BRAF:V600E, TP53:p.R248Q" />
        </div>
        <div>
          <label className="block text-sm font-medium text-sky-900">Treatment (initial drug)</label>
          <input className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" {...register("drugName")} placeholder="e.g., R-CHOP" />
        </div>
        <div>
          <label className="block text-sm font-medium text-sky-900">Outcome</label>
          <select className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" value={outcome} onChange={(e)=> setOutcome(e.target.value as Treatment["outcome"]) }>
            <option value="response">Response</option>
            <option value="stable">Stable</option>
            <option value="progression">Progression</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-sky-900">LDH at Baseline</label>
          <input className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" type="number" step="1" {...register("ldh")} />
        </div>
        <div>
          <label className="block text-sm font-medium text-sky-900">Resistance Flags</label>
          <select className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" {...register("resistance")}>
            <option value="false">No</option>
            <option value="true">Yes</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-sky-900">Progression Notes</label>
          <textarea className="mt-1 w-full rounded-lg border border-sky-200 px-3 py-2" rows={3} {...register("notes")} placeholder="Short clinical note" />
        </div>
        <div className="md:col-span-2">
          <button disabled={saving} className="w-full rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white py-2.5 font-medium shadow hover:opacity-95 disabled:opacity-60">
            {saving ? "Saving..." : "Add Case"}
          </button>
        </div>
        {message && <p className="text-sky-800 text-sm md:col-span-2">{message}</p>}
      </form>
    </div>
  );
}

function SearchCasesCard() {
  const [results, setResults] = useState<PatientCase[]>([]);
  const [loading, setLoading] = useState(false);
  const [subtype, setSubtype] = useState<{label:string; value: PatientCase["cancerSubtype"]} | null>(null);
  const [marker, setMarker] = useState("");
  const [age, setAge] = useState<string>("");
  const [region, setRegion] = useState("");

  async function search() {
    setLoading(true);
    const params = new URLSearchParams();
    if (subtype?.value) params.set("subtype", subtype.value);
    if (marker) params.set("marker", marker);
    if (age) params.set("ageRange", age);
    if (region) params.set("region", region);
    const res = await fetch(`/api/search?${params.toString()}`);
    const data = await res.json();
    setResults(data);
    setLoading(false);
  }

  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl border border-white/30 shadow p-6">
      <h2 className="text-xl font-semibold text-sky-900 mb-4">Search Similar Cases Worldwide</h2>
      <div className="grid md:grid-cols-4 gap-3 mb-4">
        <Select classNamePrefix="select" placeholder="Subtype" value={subtype} options={subtypeOptions} onChange={(v)=> setSubtype(v)} />
        <input className="rounded-lg border border-sky-200 px-3 py-2" placeholder="Genomic marker (e.g., MYD88)" value={marker} onChange={(e)=> setMarker(e.target.value)} />
        <select className="rounded-lg border border-sky-200 px-3 py-2" value={age} onChange={(e)=> setAge(e.target.value)}>
          <option value="">Age Range</option>
          {ageRanges.map((a)=> (<option key={a.value} value={a.value}>{a.label}</option>))}
        </select>
        <input className="rounded-lg border border-sky-200 px-3 py-2" placeholder="Region (e.g., Brazil)" value={region} onChange={(e)=> setRegion(e.target.value)} />
      </div>
      <button onClick={search} className="rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white px-4 py-2">Search</button>

      <div className="mt-6 grid md:grid-cols-2 gap-4">
        {loading && <p>Searching…</p>}
        {!loading && results.map((c)=> (
          <div key={c.patientId} className="rounded-xl border border-sky-200 bg-white p-4">
            <div className="flex justify-between">
              <p className="text-sky-900 font-medium">{c.cancerSubtype}</p>
              <span className="text-xs text-sky-700">{new Date(c.createdAt).toLocaleDateString()}</span>
            </div>
            <p className="text-sm text-sky-800">{c.ageRange} • {c.sex} • {c.region}</p>
            <p className="text-sm text-sky-800">Variants: {c.genomicVariants.join(", ")}</p>
            <p className="text-sm text-sky-800">Last outcome: {c.treatments[c.treatments.length-1]?.outcome}</p>
            <div className="mt-2 text-xs text-sky-700">
              For detailed data, please contact the submitting provider at {c.doctor.hospital}.
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExpertsCard() {
  const [experts, setExperts] = useState<Array<{ medicalId:string; lastName:string; specialty:string; hospital:string; region:string; yearsExperience:number; focusSubtypes: PatientCase["cancerSubtype"][] }>>([]);
  useEffect(()=> { (async ()=>{
    const res = await fetch("/api/experts");
    setExperts(await res.json());
  })(); },[]);
  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl border border-white/30 shadow p-6">
      <h2 className="text-xl font-semibold text-sky-900 mb-4">Connect with Experts</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {experts.map((e)=> (
          <div key={e.medicalId} className="rounded-xl border border-sky-200 bg-white p-4">
            <p className="text-sky-900 font-medium">Dr. {e.lastName} <span className="text-xs text-sky-700">({e.specialty})</span></p>
            <p className="text-sm text-sky-800">{e.hospital} • {e.region}</p>
            <p className="text-sm text-sky-800">Experience: {e.yearsExperience} years</p>
            <p className="text-sm text-sky-800">Focus: {e.focusSubtypes.join(", ")}</p>
            <div className="mt-2">
              <button className="rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white px-3 py-1.5">Message</button>
              <button className="ml-2 rounded-lg border border-sky-200 px-3 py-1.5">Schedule</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalyticsCard() {
  const [data, setData] = useState<{
    totalCases: number;
    bySubtype: Array<{ subtype: PatientCase["cancerSubtype"]; count: number }>;
    byRegion: Array<{ region: string; count: number }>;
    outcomes: Array<{ outcome: Treatment["outcome"]; count: number }>;
    recentChronology: Array<{ date: string; cases: number }>;
  } | null>(null);
  useEffect(()=> { (async ()=>{
    const res = await fetch("/api/analytics");
    setData(await res.json());
  })(); },[]);

  if (!data) return <div className="bg-white/80 backdrop-blur rounded-2xl border border-white/30 shadow p-6">Loading analytics…</div>;

  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl border border-white/30 shadow p-6 space-y-6">
      <h2 className="text-xl font-semibold text-sky-900">Analytics & Insights</h2>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="h-64">
          <p className="text-sky-900 font-medium mb-2">Cases by Subtype</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.bySubtype}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="subtype" hide/>
              <YAxis allowDecimals={false}/>
              <Tooltip/>
              <Bar dataKey="count" fill="#38bdf8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="h-64">
          <p className="text-sky-900 font-medium mb-2">Outcomes (Total Treatments)</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.outcomes}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="outcome"/>
              <YAxis allowDecimals={false}/>
              <Tooltip/>
              <Bar dataKey="count" fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="h-64 md:col-span-2">
          <p className="text-sky-900 font-medium mb-2">Recent Weekly Cases</p>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.recentChronology}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date"/>
              <YAxis allowDecimals={false}/>
              <Tooltip/>
              <Line type="monotone" dataKey="cases" stroke="#0ea5e9" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}