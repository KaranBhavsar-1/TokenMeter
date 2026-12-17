import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import WorkloadForm from "@/components/workload-form";

export default function AnalyzePage() {
  return (
    <>
      <header className="border-b border-slate-800 bg-[#080b14] px-4 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight text-white"
          >
            Meterline<span className="text-cyan-400">.</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>
        </div>
      </header>

      {/* <WorkloadForm /> */}
      <Suspense fallback={<p className="p-8 text-white">Loading workload form...</p>}>
  <WorkloadForm />
</Suspense>
    </>
  );
}
