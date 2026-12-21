
"use client";

import { useState, type FormEvent } from "react";
import type { WorkloadLine } from "@/lib/workload-schema";

type SaveReportResponse = {
  success: boolean;
  message?: string;
  data?: {
    reportId: string;
    publicId: string;
    manageToken: string;
    createdAt: string;
    isPublic: boolean;
  };
};

type ShareResponse = {
  success: boolean;
  message?: string;
  data?: {
    isPublic: boolean;
  };
};

type LeadResponse = {
  success: boolean;
  message?: string;
  data?: {
    emailSent: boolean;
  };
};

type SavedReport = {
  reportId: string;
  publicId: string;
  isPublic: boolean;
};

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-200 outline-none transition focus:border-cyan-400";

export default function SaveReportButton({
  workloads,
}: {
  workloads: WorkloadLine[];
}) {
  const [saving, setSaving] = useState(false);
  const [savedReport, setSavedReport] = useState<SavedReport | null>(null);
  const [updatingSharing, setUpdatingSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [consent, setConsent] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSave() {
    if (saving || savedReport) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ workloads }),
      });

      const payload = (await response.json()) as SaveReportResponse;

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(
          payload.message || "Unable to save your report."
        );
      }

      setSavedReport({
        reportId: payload.data.reportId,
        publicId: payload.data.publicId,
        isPublic: payload.data.isPublic,
      });

      try {
        sessionStorage.setItem(
          `meterline:report:${payload.data.reportId}:manage-token`,
          payload.data.manageToken
        );

        setMessage("Your report has been saved privately.");
      } catch {
        setMessage(
          "Your report was saved, but this browser could not store its management token. Sharing cannot be managed from this session."
        );
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save your report. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSharingToggle() {
    if (!savedReport || updatingSharing) return;

    setUpdatingSharing(true);
    setError("");
    setMessage("");
    setCopied(false);

    try {
      const manageToken = sessionStorage.getItem(
        `meterline:report:${savedReport.reportId}:manage-token`
      );

      if (!manageToken) {
        throw new Error(
          "Management token not found. Sharing cannot be changed from this session."
        );
      }

      const response = await fetch(
        `/api/reports/${encodeURIComponent(savedReport.publicId)}/share`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${manageToken}`,
          },
          body: JSON.stringify({
            isPublic: !savedReport.isPublic,
          }),
        }
      );

      const payload = (await response.json()) as ShareResponse;

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(
          payload.message || "Unable to update sharing settings."
        );
      }

      setSavedReport((current) =>
        current
          ? { ...current, isPublic: payload.data!.isPublic }
          : current
      );

      setMessage(
        payload.data.isPublic
          ? "Public sharing is enabled. Anyone with the link can view this report."
          : "Public sharing is disabled. The report is private again."
      );
    } catch (shareError) {
      setError(
        shareError instanceof Error
          ? shareError.message
          : "Unable to update sharing settings."
      );
    } finally {
      setUpdatingSharing(false);
    }
  }

  async function handleCopyLink() {
    if (!savedReport?.isPublic) return;

    const publicUrl = `${window.location.origin}/reports/${savedReport.publicId}`;

    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setMessage("Public report link copied.");
    } catch {
      setError(
        "Unable to copy the link. You can copy it manually from the field below."
      );
    }
  }

  async function handleLeadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!savedReport?.isPublic || submittingLead || leadSubmitted) {
      return;
    }

    setSubmittingLead(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/reports/${encodeURIComponent(savedReport.publicId)}/lead`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            companyName,
            role,
            monthlySpendBand: monthlySpendBand || undefined,
            consent,
          }),
        }
      );

      const payload = (await response.json()) as LeadResponse;

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(
          payload.message || "Unable to submit your details."
        );
      }

      setLeadSubmitted(true);

      setMessage(
        payload.data.emailSent
          ? "Your details were saved and the report link was emailed successfully."
          : "Your details were saved, but the email could not be sent. Please contact us if you still need the report link."
      );
    } catch (leadError) {
      setError(
        leadError instanceof Error
          ? leadError.message
          : "Unable to submit your details. Please try again."
      );
    } finally {
      setSubmittingLead(false);
    }
  }

  const publicUrl =
    savedReport?.isPublic && typeof window !== "undefined"
      ? `${window.location.origin}/reports/${savedReport.publicId}`
      : "";

  return (
    <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
      {!savedReport ? (
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex rounded-lg border border-cyan-400 px-5 py-3 font-semibold text-cyan-300 transition hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving report..." : "Save this report"}
        </button>
      ) : (
        <div>
          <p className="font-semibold text-emerald-400">
            Report saved successfully
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Your report is stored privately unless you explicitly enable public sharing.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSharingToggle}
              disabled={updatingSharing}
              className="inline-flex rounded-lg border border-cyan-400 px-5 py-3 font-semibold text-cyan-300 transition hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {updatingSharing
                ? "Updating..."
                : savedReport.isPublic
                  ? "Disable public sharing"
                  : "Enable public sharing"}
            </button>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                savedReport.isPublic
                  ? "bg-emerald-400/10 text-emerald-400"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {savedReport.isPublic ? "Public" : "Private"}
            </span>
          </div>

          {savedReport.isPublic && (
            <>
              <div className="mt-5">
                <label
                  htmlFor="public-report-link"
                  className="text-sm font-medium text-slate-300"
                >
                  Public report link
                </label>

                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <input
                    id="public-report-link"
                    readOnly
                    value={publicUrl}
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-300"
                  />

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
                  >
                    {copied ? "Copied!" : "Copy link"}
                  </button>
                </div>

                <a
                  href={publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-sm text-cyan-400 hover:text-cyan-300"
                >
                  Open public report
                </a>
              </div>

              <div className="mt-8 border-t border-slate-800 pt-7">
                <h3 className="text-xl font-bold">
                  Email yourself this report
                </h3>

                <p className="mt-2 text-sm text-slate-400">
Enter your details and we&apos;ll send you a link to this shared report.
                </p>

                {leadSubmitted ? (
                  <p className="mt-5 rounded-xl bg-emerald-400/10 p-4 text-sm text-emerald-400">
                    Your submission has been received. Check the status message below for email delivery information.
                  </p>
                ) : (
                  <form
                    onSubmit={handleLeadSubmit}
                    className="mt-5 space-y-5"
                  >
                    <div>
                      <label
                        htmlFor="lead-email"
                        className="text-sm font-medium text-slate-300"
                      >
                        Email address *
                      </label>
                      <input
                        id="lead-email"
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="lead-company"
                          className="text-sm font-medium text-slate-300"
                        >
                          Company name (optional)
                        </label>
                        <input
                          id="lead-company"
                          type="text"
                          maxLength={120}
                          autoComplete="organization"
                          value={companyName}
                          onChange={(event) =>
                            setCompanyName(event.target.value)
                          }
                          placeholder="Your company"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="lead-role"
                          className="text-sm font-medium text-slate-300"
                        >
                          Your role (optional)
                        </label>
                        <input
                          id="lead-role"
                          type="text"
                          maxLength={120}
                          autoComplete="organization-title"
                          value={role}
                          onChange={(event) => setRole(event.target.value)}
                          placeholder="e.g. Developer, CTO"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="lead-spend"
                        className="text-sm font-medium text-slate-300"
                      >
                        Monthly AI spend (optional)
                      </label>

                      <select
                        id="lead-spend"
                        value={monthlySpendBand}
                        onChange={(event) =>
                          setMonthlySpendBand(event.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="">Select a range</option>
                        <option value="under_1000">Under $1,000</option>
                        <option value="1000_5000">$1,000–$5,000</option>
                        <option value="5000_20000">$5,000–$20,000</option>
                        <option value="20000_100000">$20,000–$100,000</option>
                        <option value="over_100000">Over $100,000</option>
                        <option value="prefer_not_to_say">Prefer not to say</option>
                      </select>
                    </div>

                    <label className="flex items-start gap-3 text-sm text-slate-400">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                        required
                        className="mt-1 size-4 accent-cyan-400"
                      />
                      <span>
                        I agree to have these details stored so Meterline can
                        send me the requested report link. *
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={submittingLead || !consent}
                      className="inline-flex rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submittingLead
                        ? "Submitting..."
                        : "Email me this report"}
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {message && (
        <p className="mt-3 text-sm text-emerald-400" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
