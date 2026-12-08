import React, { useEffect, useRef, useState } from "react";
import { X, FileText, Building2, AlertTriangle, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { BusinessDecision, DecisionStatus } from "../types/decision";
import {
  DecisionStatusLabel,
  formatCurrencyImpact,
  formatShortDate,
} from "./StatusIndicator";
import { ExecutiveAvatar } from "./ExecutiveAvatar";

interface DecisionDetailDrawerProps {
  decision: BusinessDecision | null;
  onClose: () => void;
  onUpdateOutcome: (
    decisionId: string,
    recordedOutcome: string,
    outcomeStatus: BusinessDecision["outcomeStatus"],
    newStatus: DecisionStatus
  ) => void;
}

export const DecisionDetailDrawer: React.FC<DecisionDetailDrawerProps> = ({
  decision,
  onClose,
  onUpdateOutcome,
}) => {
  const [editingOutcome, setEditingOutcome] = useState(false);
  const [outcomeText, setOutcomeText] = useState("");
  const [statusDraft, setStatusDraft] = useState<DecisionStatus>("Approved");
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!decision) {
      setEditingOutcome(false);
      return;
    }
    const timer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [decision, onClose]);

  const startEditing = () => {
    if (!decision) return;
    setOutcomeText(decision.recordedOutcome || "");
    setStatusDraft(decision.status);
    setEditingOutcome(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decision) return;
    const trimmed = outcomeText.trim();
    const outcomeStatus: BusinessDecision["outcomeStatus"] =
      statusDraft === "Rejected"
        ? "Not Applicable (Rejected)"
        : trimmed
        ? "Recorded"
        : "Pending Review";
    onUpdateOutcome(decision.id, trimmed, outcomeStatus, statusDraft);
    setEditingOutcome(false);
  };

  return (
    <AnimatePresence>
      {decision && (
        <motion.div
          key="decision-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="decision-drawer-title"
        >
          <div className="flex-1" onClick={onClose} />
          <motion.aside
            key={decision.id}
            initial={{ x: 64, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 64, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl bg-[#101622]/95 backdrop-blur-xl h-full overflow-y-auto border-l border-white/10 flex flex-col text-slate-200 shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-[#101622]/90 backdrop-blur-xl border-b border-white/10 px-6 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono">
                  <span className="text-cyan-300">{decision.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{decision.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatShortDate(decision.decisionDate)}</span>
                  {decision.isDemo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-cyan-300 font-sans font-medium">
                        Demonstration Record
                      </span>
                    </>
                  )}
                </div>
                <h2
                  id="decision-drawer-title"
                  className="mt-1.5 text-lg font-semibold text-white leading-snug"
                >
                  {decision.title}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-md transition-colors shrink-0"
                aria-label="Close decision details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-6 space-y-6 text-sm text-slate-300 leading-relaxed">
              {/* Metadata Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-5 border-b border-white/10">
                <div>
                  <div className="text-xs text-slate-400">Status</div>
                  <div className="mt-1">
                    <DecisionStatusLabel status={decision.status} />
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Decision Maker</div>
                  <div className="mt-1.5 flex items-center gap-2 font-medium text-white">
                    <ExecutiveAvatar
                      name={decision.decisionMaker}
                      size="sm"
                    />
                    <span>{decision.decisionMaker}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Department</div>
                  <div className="mt-1 font-medium text-white flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>{decision.department}</span>
                  </div>
                </div>
              </div>

              {/* Description & Objective */}
              <section className="space-y-4 pb-5 border-b border-white/10">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Decision Description
                  </h3>
                  <p className="mt-1.5 text-slate-200">{decision.description}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Business Objective
                  </h3>
                  <p className="mt-1.5 text-slate-200">
                    {decision.businessObjective}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Reason Behind the Decision
                  </h3>
                  <p className="mt-1.5 text-slate-200">{decision.rationale}</p>
                </div>
              </section>

              {/* Financial & Expected Outcome */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-5 border-b border-white/10">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Financial Implications
                  </h3>
                  {decision.financialAmountUsd !== 0 && (
                    <div className="mt-1 font-mono tabular-nums text-base font-semibold text-cyan-300">
                      {formatCurrencyImpact(decision.financialAmountUsd)}
                    </div>
                  )}
                  <p className="mt-1 text-slate-300">
                    {decision.financialImplications}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Expected Business Outcome
                  </h3>
                  <p className="mt-1.5 text-slate-200">
                    {decision.expectedOutcome}
                  </p>
                </div>
              </section>

              {/* Recorded Business Outcome (Editable) */}
              <section className="pb-5 border-b border-white/10">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Recorded Business Outcome ({decision.outcomeStatus})
                  </h3>
                  {!editingOutcome && (
                    <button
                      type="button"
                      onClick={startEditing}
                      className="text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                    >
                      Update Outcome / Status
                    </button>
                  )}
                </div>

                {editingOutcome ? (
                  <form onSubmit={handleSave} className="mt-3 space-y-3">
                    <div>
                      <label
                        htmlFor="outcome-status-select"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Decision Status
                      </label>
                      <select
                        id="outcome-status-select"
                        value={statusDraft}
                        onChange={(e) =>
                          setStatusDraft(e.target.value as DecisionStatus)
                        }
                        className="w-full rounded-md border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="Under Review">Under Review</option>
                        <option value="Approved">Approved</option>
                        <option value="Implemented">Implemented</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="outcome-notes-textarea"
                        className="block text-xs font-medium text-slate-300 mb-1"
                      >
                        Verified Business Outcome Notes
                      </label>
                      <textarea
                        id="outcome-notes-textarea"
                        rows={3}
                        value={outcomeText}
                        onChange={(e) => setOutcomeText(e.target.value)}
                        placeholder="Document measurable operational, financial, or strategic results observed..."
                        className="w-full rounded-md border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-300 hover:bg-cyan-200 rounded-md transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Outcome</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingOutcome(false)}
                        className="px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 rounded-md transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="mt-1.5 text-slate-200">
                    {decision.recordedOutcome ||
                      "No post-implementation outcome has been verified yet."}
                  </p>
                )}
              </section>

              {/* Alternatives & Supporting Evidence */}
              <section className="grid grid-cols-1 gap-5 pb-5 border-b border-white/10">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Alternatives Considered
                  </h3>
                  {decision.alternativesConsidered.length > 0 ? (
                    <ul className="mt-2 space-y-1.5 list-disc pl-5 text-slate-300">
                      {decision.alternativesConsidered.map((alt, idx) => (
                        <li key={idx}>{alt}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-slate-400">
                      No alternatives documented in source record.
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wide">
                    Supporting Evidence
                  </h3>
                  {decision.supportingEvidence.length > 0 ? (
                    <ul className="mt-2 space-y-1.5 list-disc pl-5 text-slate-300">
                      {decision.supportingEvidence.map((ev, idx) => (
                        <li key={idx}>{ev}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-slate-400">
                      No supporting evidence items listed.
                    </p>
                  )}
                </div>
              </section>

              {/* Risks & Source Document */}
              <section className="space-y-4">
                {decision.risksIdentified.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-400 tracking-wide flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Risks Identified</span>
                    </h3>
                    <ul className="mt-2 space-y-1.5 list-disc pl-5 text-slate-300">
                      {decision.risksIdentified.map((risk, idx) => (
                        <li key={idx}>{risk}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {decision.missingInformation &&
                  decision.missingInformation.length > 0 && (
                    <div className="p-3 rounded-md bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200">
                      <div className="font-semibold">
                        Missing Information (Not Documented in Source)
                      </div>
                      <p className="mt-1 text-amber-200/80">
                        The following details were absent from the uploaded
                        document and were not inferred:{" "}
                        {decision.missingInformation.join(", ")}.
                      </p>
                    </div>
                  )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="truncate">
                      Source Document: {decision.sourceDocumentTitle} (
                      {decision.sourceDocumentId})
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {decision.isDemo
                      ? "Demonstration Record"
                      : "Uploaded Record"}{" "}
                    · {decision.dateSource || "Documented date"}
                  </span>
                </div>
              </section>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
