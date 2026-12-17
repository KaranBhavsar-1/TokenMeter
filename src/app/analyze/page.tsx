
import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";

export default function AnalyzePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080b14] px-6 text-white">
      <div className="max-w-lg text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
          <Construction size={30} />
        </div>

        <h1 className="mt-7 text-3xl font-bold">
          Workload analysis is coming next.
        </h1>

        <p className="mt-4 leading-7 text-slate-400">
          This is where you'll enter your LLM workloads and analyze
          potential cost savings. The workload form will be built in
          Phase 2.
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-blue-500 px-5 py-3 font-semibold hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
        >
          <ArrowLeft size={17} />
          Back to home
        </Link>
      </div>
    </main>
  );
}
