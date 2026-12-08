import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { DecisionStatus } from "../types/decision";

export function DecisionStatusLabel({ status }: { status: DecisionStatus }) {
  switch (status) {
    case "Implemented":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Implemented</span>
        </span>
      );
    case "Approved":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>Approved</span>
        </span>
      );
    case "Rejected":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>Rejected</span>
        </span>
      );
    case "Under Review":
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Under Review</span>
        </span>
      );
  }
}

export function formatCurrencyImpact(amount: number): string {
  if (!amount) return "—";
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(abs);
  return amount < 0 ? `-${formatted}` : `+${formatted}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return "—";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
