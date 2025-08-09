"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import Select from "react-select";
import { useRouter, useSearchParams } from "next/navigation";
import { useSessionStore } from "@/lib/store";

const hospitals = [
  { label: "Global Oncology Center", value: "Global Oncology Center" },
  { label: "São Paulo Cancer Institute", value: "São Paulo Cancer Institute" },
  { label: "Mayo Clinic", value: "Mayo Clinic" },
];

const regions = [
  { label: "United Kingdom", value: "United Kingdom" },
  { label: "Brazil", value: "Brazil" },
  { label: "United States", value: "United States" },
  { label: "Germany", value: "Germany" },
  { label: "India", value: "India" },
];

type FormValues = {
  medicalId: string;
  hospital: { label: string; value: string } | null;
  region: { label: string; value: string } | null;
  email?: string;
  passwordOrCode?: string;
};

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "/dashboard";
  const { setSession } = useSessionStore();

  const { register, handleSubmit } = useForm<FormValues>({
    defaultValues: { hospital: null, region: null },
  });
  const [selectedHospital, setSelectedHospital] = useState<FormValues["hospital"]>(null);
  const [selectedRegion, setSelectedRegion] = useState<FormValues["region"]>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState<boolean | null>(null);

  async function onSubmit(values: FormValues) {
    setError(null);
    setVerified(null);
    setLoading(true);

    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        medicalId: values.medicalId,
        hospital: selectedHospital?.value,
        region: selectedRegion?.value,
        email: values.email,
        passwordOrCode: values.passwordOrCode,
      }),
    });

    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data?.message || "Verification failed");
      setVerified(false);
      return;
    }

    setVerified(true);
    setSession(data.sessionToken, data.doctor);
    router.replace(from);
  }

  return (
    <div className="w-full max-w-md mx-auto bg-white/80 backdrop-blur rounded-2xl shadow-xl border border-white/30 p-6">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold text-sky-900">AI-Powered Global Cancer Registry</h1>
        <p className="text-sm text-sky-700">Secure doctor verification required</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-sky-900">Medical ID</label>
          <input
            className="mt-1 w-full rounded-lg border border-sky-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-400"
            placeholder="e.g., MD-12345"
            {...register("medicalId", { required: true })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-sky-900">Hospital / Clinic</label>
          <Select
            classNamePrefix="select"
            options={hospitals}
            value={selectedHospital}
            onChange={(opt) => setSelectedHospital(opt)}
            placeholder="Search hospital..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-sky-900">Region / Country</label>
          <Select
            classNamePrefix="select"
            options={regions}
            value={selectedRegion}
            onChange={(opt) => setSelectedRegion(opt)}
            placeholder="Select region..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-sky-900">Email (optional)</label>
          <input
            className="mt-1 w-full rounded-lg border border-sky-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-400"
            type="email"
            placeholder="name@hospital.org"
            {...register("email")}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-sky-900">Password or One-Time Code</label>
          <input
            className="mt-1 w-full rounded-lg border border-sky-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-400"
            type="password"
            placeholder="••••••••"
            {...register("passwordOrCode")}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white py-2.5 font-medium shadow hover:opacity-95 disabled:opacity-60"
        >
          {loading ? "Verifying credentials..." : "Verify & Login"}
        </button>

        {verified === true && (
          <p className="text-green-700 text-sm">Verified. Redirecting…</p>
        )}
        {verified === false && (
          <p className="text-red-700 text-sm">{error || "Verification failed"}</p>
        )}
      </form>

      <div className="mt-6 text-xs text-sky-800 space-y-2">
        <p>
          By continuing you agree to our <a href="/terms" className="underline">Terms</a> and acknowledge our
          <a href="/privacy" className="underline ml-1">Privacy Policy</a>. Data are anonymized and access-restricted.
        </p>
        <p>
          Need help? <a href="/contact" className="underline">Contact support</a>
        </p>
      </div>
    </div>
  );
}