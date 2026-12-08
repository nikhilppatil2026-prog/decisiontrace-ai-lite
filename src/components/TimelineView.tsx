import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { BusinessDecision } from "../types/decision";
import { DecisionStatusLabel, formatShortDate } from "./StatusIndicator";
import { ExecutiveAvatar } from "./ExecutiveAvatar";

interface TimelineViewProps {
  decisions: BusinessDecision[];
  onSelectDecision: (decision: BusinessDecision) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  decisions,
  onSelectDecision,
}) => {
  const [departmentFilter, setDepartmentFilter] = useState<string>("All");

  const departments = useMemo(() => {
    const set = new Set(decisions.map((d) => d.department));
    return ["All", ...Array.from(set)];
  }, [decisions]);

  const flattenedEvents = useMemo(() => {
    const filteredDecisions =
      departmentFilter === "All"
        ? decisions
        : decisions.filter((d) => d.department === departmentFilter);

    const events = filteredDecisions.flatMap((dec) =>
      dec.milestones.map((ms) => ({
        ...ms,
        decision: dec,
      }))
    );

    return events.sort((a, b) => b.date.localeCompare(a.date));
  }, [decisions, departmentFilter]);

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="bg-[#121826]/80 backdrop-blur-md border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-white">
            Business Decision Evolution Timeline
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Chronological record of proposals, committee reviews, approvals,
            process transitions, and verified outcomes
          </p>
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          aria-label="Filter timeline by department"
          className="px-3 py-2 text-xs font-medium border border-white/15 rounded-lg bg-[#0D131F] text-slate-200 focus:border-cyan-400/60 focus:outline-none transition-colors"
        >
          {departments.map((dept) => (
            <option key={dept} value={dept} className="bg-[#0D131F] text-slate-100">
              {dept === "All" ? "All Departments" : dept}
            </option>
          ))}
        </select>
      </div>

      {/* Chronological Feed */}
      <div className="bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-xl divide-y divide-white/[0.07] overflow-hidden">
        {flattenedEvents.map((ev, idx) => (
          <motion.div
            key={`${ev.decision.id}-${ev.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.22,
              delay: Math.min(idx * 0.025, 0.2),
              ease: [0.22, 1, 0.36, 1],
            }}
            className="p-5 hover:bg-white/[0.03] transition-colors flex flex-col md:flex-row md:items-start gap-4 md:gap-8"
          >
            <div className="md:w-36 shrink-0">
              <div className="font-mono tabular-nums text-xs font-semibold text-slate-100">
                {formatShortDate(ev.date)}
              </div>
              <div className="text-xs text-cyan-300 font-medium mt-0.5">
                {ev.stage}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-mono text-slate-300">{ev.decision.id}</span>
                <span aria-hidden="true">·</span>
                <span>{ev.decision.category}</span>
                <span aria-hidden="true">·</span>
                <span>{ev.decision.department}</span>
              </div>
              <h3 className="mt-1 text-sm font-semibold text-white">
                {ev.title}
              </h3>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                {ev.note}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-slate-400">
                  <ExecutiveAvatar name={ev.actor} />
                  <span>Actor: {ev.actor}</span>
                  <span aria-hidden="true">·</span>
                  <DecisionStatusLabel status={ev.decision.status} />
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDecision(ev.decision)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap transition-colors"
                >
                  <span>Inspect {ev.decision.id}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

