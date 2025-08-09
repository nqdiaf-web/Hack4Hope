"use client";

import { useSessionStore } from "@/lib/store";

export default function ProfilePage() {
  const { doctor } = useSessionStore();
  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-indigo-100 px-6 py-10">
      <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur rounded-2xl border border-white/30 shadow p-6">
        <h1 className="text-2xl font-semibold text-sky-900 mb-4">Profile</h1>
        <div className="space-y-2 text-sky-900">
          <p><span className="font-medium">Name:</span> Dr. {doctor?.firstName} {doctor?.lastName}</p>
          <p><span className="font-medium">Email:</span> {doctor?.email || "—"}</p>
          <p><span className="font-medium">Hospital:</span> {doctor?.hospital}</p>
          <p><span className="font-medium">Region:</span> {doctor?.region}</p>
          <p><span className="font-medium">Specialty:</span> {doctor?.specialty}</p>
        </div>
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-sky-900 mb-2">Privacy & Data Sharing</h2>
          <p className="text-sky-800 text-sm">Control visibility of your contact info on case cards. (Simulation)</p>
          <button className="mt-3 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white px-4 py-2">Save Preferences</button>
        </div>
      </div>
    </div>
  );
}