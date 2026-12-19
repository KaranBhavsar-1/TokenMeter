
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Database,
  Gauge,
  LockKeyhole,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: MessageSquareText,
    title: "Describe your workloads",
    description:
      "Enter your current models, request volume, token usage, and workload requirements manually or in plain English.",
  },
  {
    number: "02",
    icon: BarChart3,
    title: "Analyze your AI spending",
    description:
      "We compare your workloads against model pricing and identify potential opportunities to optimize costs.",
  },
  {
    number: "03",
    icon: CircleDollarSign,
    title: "Discover potential savings",
    description:
      "Get a clear breakdown of your current spend, estimated optimized spend, model alternatives, and trade-offs.",
  },
];

const benefits = [
  {
    icon: Gauge,
    title: "Find better-value models",
    description:
      "Compare models across providers and identify alternatives that fit your workload's quality requirements.",
  },
  {
    icon: Zap,
    title: "Discover pricing opportunities",
    description:
      "Estimate potential savings from prompt caching, batch processing, routing scenarios, and committed capacity.",
  },
  {
    icon: ShieldCheck,
    title: "Understand every recommendation",
    description:
      "See why a change is suggested, what assumptions are used, and what trade-offs to consider.",
  },
  {
    icon: LockKeyhole,
    title: "Stay in control of your data",
    description:
      "Analyze using workload information you provide. No connection to your provider accounts is required.",
  },
];

const faqs = [
  {
    question: "Is my data stored?",
    answer:
      "You can calculate an estimate without creating an account. If you choose to save your report, we store the report and the contact details you submit. Public report links do not expose your email address or company name.",
  },
  {
    question: "How accurate are the savings estimates?",
    answer:
      "Estimates are based on the workload information you provide and published model pricing. Actual costs can vary depending on usage patterns, provider terms, model availability, and implementation details. We show assumptions so you can evaluate each recommendation.",
  },
  {
    question: "Does this connect to my OpenAI or Anthropic account?",
    answer:
      "No. You enter your workload information yourself. The app does not connect to your provider accounts or automatically retrieve your usage.",
  },
  {
    question: "Does it send my prompts to another provider?",
    answer:
      "No real employee prompts are required for cost analysis. The optional plain-English intake feature uses an AI model to extract workload details from your description. It does not need your production prompts.",
  },
  {
    question: "Is the report free?",
    answer:
      "Yes. Workload analysis and cost estimates are free. You can optionally provide your email address to save and receive a shareable report.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080b14] text-white">
      {/* Background decoration */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute -right-40 top-80 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>

      {/* Navigation */}
      <header className="relative z-10 border-b border-white/10">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-8"
        >
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500">
              <Zap size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">
              Meterline<span className="text-blue-400">.</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <a href="#how-it-works" className="transition hover:text-white">
              How it works
            </a>
            <a href="#benefits" className="transition hover:text-white">
              Benefits
            </a>
            <a href="#faq" className="transition hover:text-white">
              FAQs
            </a>
          </div>

          <Link
            href="/analyze"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080b14]"
          >
            Get started <ArrowRight size={16} />
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-16 px-6 pb-24 pt-20 lg:grid-cols-2 lg:px-8 lg:pb-32 lg:pt-28">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-sm text-blue-300">
            <Sparkles size={15} />
            Smarter LLM cost optimization
          </div>

          <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Stop overpaying for{" "}
            <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              AI.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400">
            Find smarter ways to reduce your LLM costs. Compare models,
            analyze workloads, and uncover potential savings without
            connecting your provider accounts.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/analyze"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-6 py-4 font-semibold transition hover:-translate-y-0.5 hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080b14]"
            >
              Analyze my AI costs <ArrowRight size={18} />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center rounded-xl border border-white/15 px-6 py-4 font-semibold text-slate-300 transition hover:border-white/30 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            >
              See how it works
            </a>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-400">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400" />
              Free to use
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400" />
              No account connection
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400" />
              Transparent estimates
            </span>
          </div>
        </div>

        {/* Illustrative result preview */}
        <div className="relative">
          <div className="absolute -inset-5 rounded-3xl bg-blue-500/10 blur-3xl" />
          <div className="relative rounded-2xl border border-white/10 bg-[#111827]/90 p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-slate-400">
                  Monthly cost overview
                </p>
                <h2 className="mt-1 text-xl font-semibold">
                  Your potential savings
                </h2>
              </div>
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                <BarChart3 size={22} />
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs text-slate-400">Current spend</p>
                <p className="mt-2 text-2xl font-bold">$2,000</p>
                <p className="mt-1 text-xs text-slate-500">Per month</p>
              </div>
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                <p className="text-xs text-slate-400">Optimized estimate</p>
                <p className="mt-2 text-2xl font-bold text-emerald-400">
                  $1,150
                </p>
                <p className="mt-1 text-xs text-slate-500">Per month</p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-blue-400/20 bg-blue-400/5 p-5">
              <p className="text-sm text-slate-400">
                Potential monthly savings
              </p>
              <div className="mt-1 flex items-end justify-between gap-3">
                <p className="text-4xl font-bold text-emerald-400">$850</p>
                <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-sm font-semibold text-emerald-400">
                  42.5%
                </span>
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[42.5%] rounded-full bg-emerald-400" />
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-500">
                <span>Potential savings</span>
                <span>42.5%</span>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3 text-sm text-slate-400">
              <Clock3 size={16} />
              Example analysis based on a fictional workload
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Illustrative figures only. Not actual customer results or a
              guaranteed saving. Actual estimates depend on your workloads
              and the pricing data used.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="relative z-10 border-y border-white/10 bg-white/[0.02] px-6 py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
              Simple process
            </p>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              From usage to optimization in three steps.
            </h2>
            <p className="mt-4 leading-7 text-slate-400">
              Understand where your LLM budget goes and explore ways to
              make it work harder.
            </p>
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <article
                  key={step.number}
                  className="rounded-2xl border border-white/10 bg-[#111827]/70 p-7"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                      <Icon size={23} />
                    </div>
                    <span className="text-sm font-semibold text-slate-600">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-7 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-3 leading-7 text-slate-400">
                    {step.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section
        id="benefits"
        className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Why Meterline
          </p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
            Optimize spending without guessing.
          </h2>
          <p className="mt-4 leading-7 text-slate-400">
            Get practical cost insights while keeping quality requirements
            and trade-offs in view.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <article
                key={benefit.title}
                className="flex gap-5 rounded-2xl border border-white/10 bg-white/[0.025] p-6"
              >
                <div className="h-fit rounded-xl bg-blue-500/10 p-3 text-blue-400">
                  <Icon size={22} />
                </div>
                <div>
                  <h3 className="font-semibold">{benefit.title}</h3>
                  <p className="mt-2 leading-7 text-slate-400">
                    {benefit.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Privacy explanation */}
      <section className="relative z-10 px-6 pb-24">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 rounded-2xl border border-blue-400/20 bg-blue-400/[0.05] p-8 md:flex-row md:items-center md:justify-between md:p-10">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-blue-300">
              <Database size={19} />
              <span className="text-sm font-semibold">Your data, your choice</span>
            </div>
            <h2 className="mt-4 text-2xl font-bold">
              Analyze first. Save only if you want to.
            </h2>
            <p className="mt-3 leading-7 text-slate-400">
              You can calculate an estimate without creating an account.
              Providing your email is optional and only needed if you want
              to save and receive a report.
            </p>
          </div>
          <Link
            href="/analyze"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-500 px-6 py-4 font-semibold transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
          >
            Start analyzing <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="relative z-10 border-t border-white/10 bg-white/[0.02] px-6 py-24"
      >
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
              FAQs
            </p>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              {/* Questions? We've got answers. */}
              Questions? We&apos;ve got answers.
            </h2>
          </div>

          <div className="mt-12 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-white/10 bg-[#111827]/70 p-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                  {faq.question}
                  <span className="text-xl text-blue-400 transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-4 leading-7 text-slate-400">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="font-bold text-white">
            Meterline<span className="text-blue-400">.</span>
          </Link>
          <p>
            Cost estimates are informational and depend on your inputs and
            published pricing.
          </p>
          <div className="flex gap-5">
            <a href="#faq" className="transition hover:text-white">
              Privacy & FAQs
            </a>
            <a
              href="mailto:hello@meterline.example"
              className="transition hover:text-white"
            >
              Contact
            </a>
          </div>
        </div>
        <p className="mx-auto mt-5 max-w-7xl text-xs text-slate-600">
          {/* © {new Date().getFullYear()} Meterline. Assignment project concept. */}
          © 2026 Meterline. Assignment project concept.
        </p>
      </footer>
    </main>
  );
}
