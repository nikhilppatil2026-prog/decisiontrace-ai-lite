import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Upload,
  MessageSquareText,
  Network,
  Building2,
  GitCompareArrows,
} from "lucide-react";
import { motion } from "motion/react";
import {
  ActiveTab,
  BusinessDecision,
  BusinessDocument,
} from "../types/decision";
import {
  DecisionStatusLabel,
  formatCurrencyImpact,
  formatShortDate,
} from "./StatusIndicator";
import { ExecutiveAvatar } from "./ExecutiveAvatar";
import { computeDashboardMetrics } from "../utils/decisionUtils";

interface DashboardViewProps {
  decisions: BusinessDecision[];
  documents: BusinessDocument[];
  onSelectDecision: (decision: BusinessDecision) => void;
  onNavigate: (tab: ActiveTab) => void;
}

const SCOPE_OPTIONS: Array<{
  id: "all" | "uploaded" | "demo";
  label: string;
}> = [
  { id: "all", label: "All Records" },
  { id: "uploaded", label: "Uploaded Only" },
  { id: "demo", label: "Demo Only" },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  decisions,
  documents,
  onSelectDecision,
  onNavigate,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
  const [bannerImgError, setBannerImgError] = useState(false);
  const [recordScope, setRecordScope] = useState<"all" | "uploaded" | "demo">(
    "all"
  );

  const scopedDecisions = useMemo(() => {
    if (recordScope === "uploaded") return decisions.filter((d) => !d.isDemo);
    if (recordScope === "demo") return decisions.filter((d) => d.isDemo);
    return decisions;
  }, [decisions, recordScope]);

  const scopedDocuments = useMemo(() => {
    if (recordScope === "uploaded") return documents.filter((d) => !d.isDemo);
    if (recordScope === "demo") return documents.filter((d) => d.isDemo);
    return documents;
  }, [documents, recordScope]);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        decisions,
        documents,
        scopedDecisions,
        scopedDocuments
      ),
    [scopedDecisions, scopedDocuments, decisions, documents]
  );

  // SVG Donut ring geometry
  const donutSegments = useMemo(() => {
    const total = Math.max(1, metrics.totalDecisions);
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const items = [
      { label: "Implemented", count: metrics.implementedCount, color: "#34D399" },
      { label: "Approved", count: metrics.approvedCount, color: "#60A5FA" },
      { label: "Under Review", count: metrics.reviewCount, color: "#22D3EE" },
      { label: "Rejected", count: metrics.rejectedCount, color: "#94A3B8" },
    ];

    let offset = 0;
    return items.map((item) => {
      const length = (item.count / total) * circumference;
      const seg = {
        ...item,
        circumference,
        dashArray: `${length} ${circumference - length}`,
        dashOffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [metrics]);

  // Monthly Decision Activity chart data
  const monthlyActivity = useMemo(() => {
    const monthBuckets = new Map<
      string,
      {
        label: string;
        sortKey: string;
        approved: number;
        rejected: number;
        review: number;
      }
    >();

    const baselineMonths = [
      { key: "2026-01", label: "Jan" },
      { key: "2026-02", label: "Feb" },
      { key: "2026-03", label: "Mar" },
      { key: "2026-04", label: "Apr" },
      { key: "2026-05", label: "May" },
      { key: "2026-06", label: "Jun" },
    ];
    for (const m of baselineMonths) {
      monthBuckets.set(m.key, {
        label: m.label,
        sortKey: m.key,
        approved: 0,
        rejected: 0,
        review: 0,
      });
    }

    for (const dec of scopedDecisions) {
      const ym = dec.decisionDate.slice(0, 7);
      if (!ym) continue;
      if (!monthBuckets.has(ym)) {
        const dt = new Date(`${ym}-01T00:00:00`);
        const label = Number.isNaN(dt.getTime())
          ? ym
          : dt.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
        monthBuckets.set(ym, {
          label,
          sortKey: ym,
          approved: 0,
          rejected: 0,
          review: 0,
        });
      }
      const bucket = monthBuckets.get(ym)!;
      if (dec.status === "Rejected") bucket.rejected += 1;
      else if (dec.status === "Under Review") bucket.review += 1;
      else bucket.approved += 1;
    }

    return Array.from(monthBuckets.values()).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    );
  }, [scopedDecisions]);

  const maxMonthlyCount = Math.max(
    2,
    ...monthlyActivity.map((m) => m.approved + m.rejected + m.review)
  );

  // Category distribution for Business Performance Insights
  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const dec of scopedDecisions) {
      counts.set(dec.category, (counts.get(dec.category) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [scopedDecisions]);

  const recentDecisions = useMemo(() => {
    return [...scopedDecisions]
      .sort((a, b) => b.decisionDate.localeCompare(a.decisionDate))
      .slice(0, 6);
  }, [scopedDecisions]);

  return (
    <div className="space-y-6">
      {/* Google Flow Frosted Executive Hero Stage */}
      <section className="relative bg-gradient-to-br from-[#131A29]/90 via-[#111826]/85 to-[#131D2D]/90 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_20px_60px_-24px_rgba(0,0,0,0.7)]">
        <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5 relative">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Apex Manufacturing Solutions · Enterprise Decision Studio
            </div>
            <h2 className="mt-2 text-xl sm:text-2xl font-semibold text-white tracking-tight text-balance">
              Every Business Decision Has a Story. Never Lose It.
            </h2>
            <p className="mt-2.5 text-sm text-slate-300 leading-relaxed max-w-2xl">
              Preserve the commercial rationale, financial modeling, vendor
              comparisons, and operational outcomes behind executive approvals
              and rejected proposals in one searchable audit trail.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("documents")}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 hover:from-cyan-200 hover:to-indigo-200 rounded-md transition-all shadow-[0_0_20px_-5px_rgba(56,189,248,0.5)] whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Analyze Business Document</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("assistant")}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-100 bg-white/[0.07] border border-white/15 hover:bg-white/[0.12] rounded-md transition-colors whitespace-nowrap"
            >
              <MessageSquareText className="w-3.5 h-3.5 text-cyan-300" />
              <span>Ask AI Analyst</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("graph")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] rounded-md transition-colors whitespace-nowrap"
            >
              <Network className="w-3.5 h-3.5 text-indigo-300" />
              <span>Explore Knowledge Graph</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0D131F] border-t lg:border-t-0 lg:border-l border-white/10 min-h-[220px] relative overflow-hidden">
          {!bannerImgError ? (
            <>
              <img
                src="/src/assets/images/executive_decision_banner_1796710523751.jpg"
                alt="Isometric enterprise manufacturing facility and connected business intelligence nodes"
                referrerPolicy="no-referrer"
                onError={() => setBannerImgError(true)}
                className="w-full h-full object-cover opacity-85 brightness-95 saturate-[0.95]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-tr from-[#0B101B]/65 via-indigo-500/10 to-amber-400/10 pointer-events-none"
              />
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-slate-900 to-indigo-950 text-slate-200">
              <Building2 className="w-10 h-10 text-cyan-400 mb-2" />
              <div className="text-xs font-medium">
                Enterprise Manufacturing Architecture
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Record Scope Switcher with Fluid layoutId Highlight */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-lg px-4 py-2.5">
        <div className="text-xs text-slate-400">
          Dataset View:{" "}
          <span className="font-mono tabular-nums text-sky-300 font-medium">
            {metrics.uploadedDecisionsCount} uploaded
          </span>{" "}
          ·{" "}
          <span className="font-mono tabular-nums text-cyan-300 font-medium">
            {metrics.demoDecisionsCount} demonstration
          </span>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-black/40 border border-white/[0.07] rounded-md">
          {SCOPE_OPTIONS.map((opt) => {
            const count =
              opt.id === "all"
                ? decisions.length
                : opt.id === "uploaded"
                ? metrics.uploadedDecisionsCount
                : metrics.demoDecisionsCount;
            const active = recordScope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRecordScope(opt.id)}
                className={`relative px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                  active ? "text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="flowScopePill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-sm bg-white/[0.12] border border-white/15"
                  />
                )}
                <span className="relative z-10">
                  {opt.label} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Metrics Row with Luminous Sparklines */}
      <section
        aria-label="Key Decision Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-[#121826]/75 backdrop-blur-md border border-white/10 hover:border-sky-400/35 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-400">
              Total Business Decisions
            </div>
            <svg viewBox="0 0 64 20" className="w-14 h-5 shrink-0" aria-hidden="true">
              <path
                d="M2 16 L14 13 L26 14 L38 8 L50 9 L62 3"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-white font-mono tabular-nums">
              {metrics.totalDecisions}
            </span>
            <span className="text-xs text-sky-300 font-medium">
              {metrics.uploadedDecisionsCount} uploaded ·{" "}
              {metrics.demoDecisionsCount} demo
            </span>
          </div>
        </div>

        <div className="bg-[#121826]/75 backdrop-blur-md border border-white/10 hover:border-indigo-400/35 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-400">
              Documents Analyzed
            </div>
            <svg viewBox="0 0 64 20" className="w-14 h-5 shrink-0" aria-hidden="true">
              <path
                d="M2 15 L14 15 L26 10 L38 11 L50 6 L62 4"
                fill="none"
                stroke="#818CF8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-white font-mono tabular-nums">
              {metrics.documentsAnalyzed}
            </span>
            <span className="text-xs text-indigo-300 font-medium">
              {metrics.uploadedDocumentsCount} uploaded ·{" "}
              {metrics.demoDocumentsCount} demo
            </span>
          </div>
        </div>

        <div className="bg-[#121826]/75 backdrop-blur-md border border-white/10 hover:border-amber-400/35 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-400">
              Pending Decision Reviews
            </div>
            <svg viewBox="0 0 64 20" className="w-14 h-5 shrink-0" aria-hidden="true">
              <path
                d="M2 8 L14 12 L26 7 L38 13 L50 10 L62 11"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-amber-300 font-mono tabular-nums">
              {metrics.pendingReviews}
            </span>
            <span className="text-xs text-amber-300/85 font-medium">
              Awaiting outcome check
            </span>
          </div>
        </div>

        <div className="bg-[#121826]/75 backdrop-blur-md border border-white/10 hover:border-cyan-400/35 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-400">
              Recorded Business Outcomes
            </div>
            <svg viewBox="0 0 64 20" className="w-14 h-5 shrink-0" aria-hidden="true">
              <path
                d="M2 17 L14 14 L26 11 L38 10 L50 5 L62 2"
                fill="none"
                stroke="#22D3EE"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-cyan-300 font-mono tabular-nums">
              {metrics.recordedOutcomes}
            </span>
            <span className="text-xs text-cyan-300/90 font-medium">
              Verified in records
            </span>
          </div>
        </div>
      </section>

      {/* Middle Analytics Grid: Decision Activity Chart + Business Performance Insights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Decision Activity SVG Chart */}
        <div className="lg:col-span-7 bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Decision Activity
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Monthly decision volume by governance outcome
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-400" />
                <span>Approved / Implemented</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-cyan-400" />
                <span>Under Review</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-400" />
                <span>Rejected</span>
              </span>
            </div>
          </div>

          <div className="mt-6 relative">
            {(() => {
              const svgW = 580;
              const svgH = 230;
              const padL = 30;
              const padR = 12;
              const padT = 22;
              const padB = 30;
              const plotW = svgW - padL - padR;
              const plotH = svgH - padT - padB;
              const cols = Math.max(1, monthlyActivity.length);
              const step = plotW / cols;
              const barW = Math.min(38, step * 0.54);
              const hoveredItem = monthlyActivity.find(
                (m) => m.sortKey === hoveredMonth
              );

              return (
                <div className="relative">
                  {hoveredItem && (
                    <div className="mb-2 inline-flex items-center gap-2 bg-black/80 border border-white/15 text-white text-xs rounded-md px-2.5 py-1 font-mono tabular-nums">
                      <span>{hoveredItem.label}:</span>
                      <span>
                        {hoveredItem.approved +
                          hoveredItem.review +
                          hoveredItem.rejected}{" "}
                        total
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-sky-300">
                        {hoveredItem.approved} approved/impl
                      </span>
                      <span className="text-cyan-300">
                        {hoveredItem.review} review
                      </span>
                      <span className="text-slate-300">
                        {hoveredItem.rejected} rejected
                      </span>
                    </div>
                  )}

                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-56 overflow-visible"
                    role="img"
                    aria-label="Monthly Decision Activity Stacked Bar Chart"
                  >
                    {[0, 0.5, 1].map((ratio) => {
                      const y = padT + plotH * (1 - ratio);
                      const tickVal = Math.round(maxMonthlyCount * ratio);
                      return (
                        <g key={ratio}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={svgW - padR}
                            y2={y}
                            stroke={
                              ratio === 0
                                ? "rgba(255,255,255,0.22)"
                                : "rgba(255,255,255,0.08)"
                            }
                            strokeDasharray={ratio === 0 ? undefined : "3 3"}
                            strokeWidth="1"
                          />
                          <text
                            x={padL - 8}
                            y={y + 4}
                            textAnchor="end"
                            className="text-[10px] font-mono fill-slate-400"
                          >
                            {tickVal}
                          </text>
                        </g>
                      );
                    })}

                    {monthlyActivity.map((item, idx) => {
                      const total =
                        item.approved + item.review + item.rejected;
                      const cx = padL + step * idx + step / 2;
                      const x = cx - barW / 2;
                      const hApproved =
                        (item.approved / maxMonthlyCount) * plotH;
                      const hReview = (item.review / maxMonthlyCount) * plotH;
                      const hRejected =
                        (item.rejected / maxMonthlyCount) * plotH;
                      const baseY = padT + plotH;

                      const yApproved = baseY - hApproved;
                      const yReview = yApproved - hReview;
                      const yRejected = yReview - hRejected;
                      const topY = baseY - (hApproved + hReview + hRejected);

                      return (
                        <g
                          key={item.sortKey}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredMonth(item.sortKey)}
                          onMouseLeave={() => setHoveredMonth(null)}
                        >
                          <rect
                            x={padL + step * idx}
                            y={padT}
                            width={step}
                            height={plotH}
                            fill={
                              hoveredMonth === item.sortKey
                                ? "rgba(56,189,248,0.08)"
                                : "transparent"
                            }
                            rx="4"
                          />
                          {item.approved > 0 && (
                            <rect
                              x={x}
                              y={yApproved}
                              width={barW}
                              height={Math.max(4, hApproved)}
                              fill="#60A5FA"
                              rx="2"
                            />
                          )}
                          {item.review > 0 && (
                            <rect
                              x={x}
                              y={yReview}
                              width={barW}
                              height={Math.max(4, hReview)}
                              fill="#22D3EE"
                              rx="2"
                            />
                          )}
                          {item.rejected > 0 && (
                            <rect
                              x={x}
                              y={yRejected}
                              width={barW}
                              height={Math.max(4, hRejected)}
                              fill="#94A3B8"
                              rx="2"
                            />
                          )}
                          {total === 0 && (
                            <rect
                              x={x}
                              y={baseY - 3}
                              width={barW}
                              height={3}
                              fill="rgba(255,255,255,0.12)"
                              rx="1"
                            />
                          )}
                          {total > 0 && (
                            <text
                              x={cx}
                              y={Math.max(12, topY - 6)}
                              textAnchor="middle"
                              className="text-[11px] font-mono font-semibold fill-slate-200"
                            >
                              {total}
                            </text>
                          )}
                          <text
                            x={cx}
                            y={svgH - 8}
                            textAnchor="middle"
                            className="text-[11px] font-mono fill-slate-400"
                          >
                            {item.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              );
            })()}
          </div>

          <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <span>
              Chronological audit across procurement, CapEx, operations, and
              commercial records
            </span>
            <button
              type="button"
              onClick={() => onNavigate("timeline")}
              className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
            >
              <span>Open Business Timeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Business Performance Insights with Interactive Donut */}
        <div className="lg:col-span-5 bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Business Performance Insights
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregated strictly from documented financial and operational
              records
            </p>

            {/* Interactive Governance Distribution Donut + Legend */}
            <div className="mt-4 flex items-center gap-5 py-3 border-y border-white/10">
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 88 88" className="w-24 h-24 -rotate-90">
                  <circle
                    cx="44"
                    cy="44"
                    r="34"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="10"
                  />
                  {donutSegments.map((seg) =>
                    seg.count > 0 ? (
                      <circle
                        key={seg.label}
                        cx="44"
                        cy="44"
                        r="34"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={hoveredSegment === seg.label ? 12 : 10}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        className="cursor-pointer transition-all duration-150"
                        onMouseEnter={() => setHoveredSegment(seg.label)}
                        onMouseLeave={() => setHoveredSegment(null)}
                      />
                    ) : null
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  {(() => {
                    const active = donutSegments.find(
                      (s) => s.label === hoveredSegment
                    );
                    if (active) {
                      const pct = Math.round(
                        (active.count / Math.max(1, metrics.totalDecisions)) *
                          100
                      );
                      return (
                        <>
                          <span className="text-base font-semibold font-mono tabular-nums text-white">
                            {pct}%
                          </span>
                          <span className="text-[9px] text-slate-400 text-center leading-tight px-1">
                            {active.label}
                          </span>
                        </>
                      );
                    }
                    return (
                      <>
                        <span className="text-base font-semibold font-mono tabular-nums text-white">
                          {metrics.totalDecisions}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Total
                        </span>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="flex-1 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {donutSegments.map((seg) => (
                  <button
                    key={seg.label}
                    type="button"
                    onMouseEnter={() => setHoveredSegment(seg.label)}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className={`flex items-center gap-1.5 text-left rounded-sm px-1.5 py-0.5 transition-colors ${
                      hoveredSegment === seg.label ? "bg-white/10" : ""
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-slate-300 truncate">{seg.label}</span>
                    <span className="ml-auto font-mono tabular-nums font-semibold text-white">
                      {seg.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Financial Impact Summary */}
            <div className="mt-4 grid grid-cols-3 gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="text-xs text-slate-400">Documented Savings</div>
                <div className="mt-1 text-sm font-semibold text-emerald-300 font-mono tabular-nums">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                  }).format(metrics.costSavingsTotal)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">CapEx Preserved</div>
                <div className="mt-1 text-sm font-semibold text-sky-300 font-mono tabular-nums">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                  }).format(metrics.rejectedCapexPreserved)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Committed Spend</div>
                <div className="mt-1 text-sm font-semibold text-white font-mono tabular-nums">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                  }).format(metrics.committedSpend)}
                </div>
              </div>
            </div>

            {/* Category Distribution */}
            <div className="mt-4 space-y-2.5">
              <div className="text-xs font-medium text-slate-400">
                Decisions by Business Category
              </div>
              {categoryBreakdown.slice(0, 4).map(({ category, count }) => {
                const widthPct = Math.round(
                  (count / Math.max(1, metrics.totalDecisions)) * 100
                );
                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-200 truncate pr-2">
                        {category}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400 shrink-0">
                        {count} ({widthPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/[0.08] rounded-xs overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 rounded-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Active Policy Tension & Decision Story Spotlight */}
      {(() => {
        const bufferDec = decisions.find((d) => d.id === "DEC-005");
        const workingCapDec = decisions.find((d) => d.id === "DEC-006");
        if (!bufferDec || !workingCapDec) return null;
        return (
          <section className="bg-gradient-to-r from-[#171A26]/90 via-[#1D1B22]/85 to-[#121B28]/90 backdrop-blur-md border border-amber-400/25 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5 max-w-3xl">
              <div className="p-2.5 rounded-md bg-amber-400/15 text-amber-300 border border-amber-400/25 shrink-0 mt-0.5">
                <GitCompareArrows className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-amber-300">
                  Documented Policy Tension Detected · Procurement vs. Finance
                </div>
                <h3 className="mt-1 text-sm font-semibold text-white">
                  Safety Stock Expansion (DEC-005) vs. Working Capital Cap
                  (DEC-006)
                </h3>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  January&apos;s +20% safety stock buffer raised Plant A &amp; B
                  uptime to 99.4% but tied up $310,000 in cash. May&apos;s -15%
                  inventory reduction mandate targets $260,000 cash release,
                  creating friction on non-SLA 6061 aluminum billets.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSelectDecision(bufferDec)}
                className="px-3 py-2 text-xs font-medium text-slate-200 bg-white/[0.06] border border-white/15 hover:bg-white/[0.12] rounded-md transition-colors whitespace-nowrap"
              >
                Inspect DEC-005
              </button>
              <button
                type="button"
                onClick={() => onSelectDecision(workingCapDec)}
                className="px-3 py-2 text-xs font-medium text-slate-200 bg-white/[0.06] border border-white/15 hover:bg-white/[0.12] rounded-md transition-colors whitespace-nowrap"
              >
                Inspect DEC-006
              </button>
              <button
                type="button"
                onClick={() => onNavigate("assistant")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 rounded-md transition-colors whitespace-nowrap"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                <span>Reconcile in AI Assistant</span>
              </button>
            </div>
          </section>
        );
      })()}

      {/* Recent Business Decisions Table */}
      <section className="bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Recent Business Decisions
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select any record to inspect rationale, evidence, alternatives,
              and recorded outcomes
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("decisions")}
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
          >
            <span>View Full Registry</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          {recentDecisions.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <h3 className="text-sm font-semibold text-white">
                No uploaded business decisions in this view yet
              </h3>
              <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
                Upload a PDF, DOCX, TXT, or XLSX business document to extract
                and store your own company decision records.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("documents")}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-300 hover:bg-cyan-200 rounded-md transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload First Document</span>
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03] text-xs font-medium text-slate-400">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Business Decision</th>
                  <th className="py-2.5 px-4">Category &amp; Department</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Financial Impact</th>
                  <th className="py-2.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {recentDecisions.map((dec) => (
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
                    className="hover:bg-white/[0.05] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                      <div className="text-slate-200">{dec.id}</div>
                      <div
                        className={`font-sans text-[11px] font-medium mt-0.5 ${
                          dec.isDemo ? "text-cyan-300" : "text-sky-300"
                        }`}
                      >
                        {dec.isDemo ? "Demo" : "Uploaded"}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="flex items-center gap-3">
                        <ExecutiveAvatar name={dec.decisionMaker} />
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate">
                            {dec.title}
                          </div>
                          <div className="text-xs text-slate-400 truncate mt-0.5">
                            {dec.decisionMaker}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                      <span>{dec.category}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span className="text-slate-400">{dec.department}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <DecisionStatusLabel status={dec.status} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-200 whitespace-nowrap">
                      {formatCurrencyImpact(dec.financialAmountUsd)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-400 whitespace-nowrap">
                      {formatShortDate(dec.decisionDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
