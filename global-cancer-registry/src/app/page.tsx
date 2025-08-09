import { Suspense } from "react";
import LoginForm from "./components/LoginForm";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-indigo-100 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.25),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(99,102,241,0.25),transparent_50%)]" />
      <header className="relative z-10 px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white font-bold">GCR</div>
          <div>
            <p className="text-sky-900 font-semibold">Global Cancer Registry</p>
            <p className="text-sky-700 text-sm">AI-Powered Global Cancer Registry</p>
          </div>
        </div>
        <a href="#login" className="text-sky-800 hover:underline">Doctor Login</a>
      </header>

      <main className="relative z-10 grid place-items-center px-6 py-10">
        <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-extrabold text-sky-900 leading-tight">
              Collaborate globally. Treat locally.
            </h1>
            <p className="text-sky-800 text-lg">
              Upload anonymized lymphoma cases, search worldwide cohorts, and tap into AI insights.
            </p>
            <ul className="text-sky-800 list-disc ml-5 text-sm space-y-1">
              <li>Doctor-only verified access</li>
              <li>Anonymized genomic, treatment, and progression data</li>
              <li>Analytics and expert connection</li>
            </ul>
          </div>
          <div id="login">
            <Suspense>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-6 py-6 text-sky-700 text-sm flex justify-between">
        <div className="space-x-4">
          <a href="/privacy" className="hover:underline">Privacy</a>
          <a href="/terms" className="hover:underline">Terms</a>
          <a href="/contact" className="hover:underline">Contact</a>
        </div>
        <p>© {new Date().getFullYear()} GCR</p>
      </footer>
    </div>
  );
}
