import React, { useMemo, useState } from "react";
import { Search, Plus, ArrowUpRight, Download } from "lucide-react";
import { motion } from "motion/react";
import {
  BUSINESS_DECISION_CATEGORIES,
  BusinessDecision,
  DecisionCategory,
  DecisionStatus,
} from "../types/decision";
import {
  DecisionStatusLabel,
  formatCurrencyImpact,
  formatShortDate,
} from "./StatusIndicator";
import { ExecutiveAvatar } from "./ExecutiveAvatar";
import { buildDecisionsCsv, filterDecisions } from "../utils/decisionUtils";

interface DecisionRegistryViewProps {
  decisions: BusinessDecision[];
  onSelectDecision: (decision: BusinessDecision) => void;
  onOpenDocuments: () => void;
}

const STATUS_FILTERS: Array<"All" | DecisionStatus> = [
  "All",
  "Approved",
  "Implemented",
  "Under Review",
  "Rejected",
];

export const DecisionRegistryView: React.FC<DecisionRegistryViewProps> = ({
  decisions,
  onSelectDecision,
  onOpenDocuments,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | DecisionCategory
  >("All");
  const [selectedStatus, setSelectedStatus] = useState<"All" | DecisionStatus>(
    "All"
  );

  const filteredDecisions = useMemo(
    () =>
      filterDecisions(decisions, {
        query: searchQuery,
        category: selectedCategory,
        status: selectedStatus,
      }),
    [decisions, searchQuery, selectedCategory, selectedStatus]
  );

  const handleExportCsv = () => {
    if (filteredDecisions.length === 0) return;
    const csv = buildDecisionsCsv(filteredDecisions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `decisiontrace-registry-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search decisions, rationale, makers, or documents..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-white/15 rounded-md bg-black/35 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(
                  e.target.value as "All" | DecisionCategory
                )
              }
              aria-label="Filter by Business Decision Category"
              className="px-3 py-2 text-xs font-medium border border-white/15 rounded-md bg-slate-900 text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="All">All Business Categories (9)</option>
              {BUSINESS_DECISION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredDecisions.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onOpenDocuments}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-300 to-sky-300 hover:from-cyan-200 hover:to-sky-200 rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Extract New Decision</span>
            </button>
          </div>
        </div>

        {/* Status Segmented Filter with layoutId */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-black/40 border border-white/[0.07] rounded-md">
            {STATUS_FILTERS.map((status) => {
              const active = selectedStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  className={`relative px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                    active
                      ? "text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="flowRegistryStatusPill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-sm bg-white/[0.12] border border-white/15"
                    />
                  )}
                  <span className="relative z-10">{status}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-400 font-mono tabular-nums">
            Showing {filteredDecisions.length} of {decisions.length} records
          </div>
        </div>
      </div>

      {/* Registry Table */}
      <div className="bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden">
        {filteredDecisions.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <h3 className="text-sm font-semibold text-white">
              No matching business decisions found
            </h3>
            <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
              Adjust your search terms or category filters, or upload a business
              document to extract new structured decision records.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setSelectedStatus("All");
              }}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-cyan-300 hover:bg-white/10 rounded-md transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03] text-xs font-medium text-slate-400">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Decision &amp; Rationale</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Owner / Dept</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Financial Impact</th>
                  <th className="py-2.5 px-4 text-right">Date</th>
                  <th className="py-2.5 px-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredDecisions.map((dec) => (
                  <tr
                    key={dec.id}
                    tabIndex={0}
                    aria-label={`Inspect decision ${dec.id}: ${dec.title}`}
                    onClick={() => onSelectDecision(dec)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectDecision(dec);
                      }
                    }}
                    className="hover:bg-white/[0.05] cursor-pointer transition-colors group"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-400 whitespace-nowrap align-top">
                      <div className="text-slate-200">{dec.id}</div>
                      <div
                        className={`font-sans text-[11px] mt-0.5 ${
                          dec.isDemo ? "text-cyan-300" : "text-sky-300"
                        }`}
                      >
                        {dec.isDemo ? "Demo" : "Uploaded"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-md align-top">
                      <div className="font-medium text-white group-hover:text-cyan-300 transition-colors">
                        {dec.title}
                      </div>
                      <div className="text-xs text-slate-400 line-clamp-2 mt-1">
                        {dec.rationale}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 font-mono">
                        Source: {dec.sourceDocumentTitle}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap align-top">
                      {dec.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 align-top">
                      <div className="flex items-center gap-2.5">
                        <ExecutiveAvatar name={dec.decisionMaker} />
                        <div>
                          <div className="text-slate-100 font-medium">
                            {dec.decisionMaker}
                          </div>
                          <div className="text-slate-400 mt-0.5">
                            {dec.department}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      <DecisionStatusLabel status={dec.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-200 whitespace-nowrap align-top">
                      {formatCurrencyImpact(dec.financialAmountUsd)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-400 whitespace-nowrap align-top">
                      {formatShortDate(dec.decisionDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right align-top">
                      <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 transition-colors inline-block" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
