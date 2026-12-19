import Link from "next/link";
import ResultsDashboard from "@/components/results-dashboard";

export default function ResultsPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight text-cyan-400"
          >
            Meterline
          </Link>

          <Link
            href="/analyze"
            className="text-sm text-slate-300 transition hover:text-cyan-400"
          >
            New analysis
          </Link>
        </div>
      </header>

      <ResultsDashboard />
    </main>
  );
}