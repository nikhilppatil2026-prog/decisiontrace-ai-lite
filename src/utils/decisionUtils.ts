import {
  BUSINESS_DECISION_CATEGORIES,
  BusinessDecision,
  BusinessDocument,
  DecisionCategory,
  DecisionStatus,
} from "../types/decision";

export function normalizeCategory(raw: string): DecisionCategory {
  const cleaned = (raw || "").trim().toLowerCase();
  const exact = BUSINESS_DECISION_CATEGORIES.find(
    (c) => c.toLowerCase() === cleaned
  );
  if (exact) return exact;

  const partial = BUSINESS_DECISION_CATEGORIES.find((c) => {
    const base = c.replace(" Decisions", "").toLowerCase();
    const firstWord = base.split(" ")[0];
    return cleaned.includes(base) || (firstWord.length >= 4 && cleaned.includes(firstWord));
  });
  return partial || "Strategic Decisions";
}

export function normalizeStatus(raw: string): DecisionStatus {
  const lower = (raw || "").trim().toLowerCase();
  if (lower.includes("reject")) return "Rejected";
  if (lower.includes("implement")) return "Implemented";
  if (lower.includes("review")) return "Under Review";
  return "Approved";
}

export interface DecisionFilterOptions {
  query?: string;
  category?: "All" | DecisionCategory;
  status?: "All" | DecisionStatus;
}

export function filterDecisions(
  decisions: BusinessDecision[],
  options: DecisionFilterOptions
): BusinessDecision[] {
  const q = (options.query || "").trim().toLowerCase();
  const category = options.category || "All";
  const status = options.status || "All";

  return decisions
    .filter((d) => {
      if (category !== "All" && d.category !== category) {
        return false;
      }
      if (status !== "All" && d.status !== status) {
        return false;
      }
      if (!q) return true;
      return (
        d.id.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.rationale.toLowerCase().includes(q) ||
        d.decisionMaker.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q) ||
        d.sourceDocumentTitle.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.decisionDate.localeCompare(a.decisionDate));
}

export interface DashboardMetrics {
  totalDecisions: number;
  documentsAnalyzed: number;
  uploadedDecisionsCount: number;
  demoDecisionsCount: number;
  uploadedDocumentsCount: number;
  demoDocumentsCount: number;
  pendingReviews: number;
  recordedOutcomes: number;
  costSavingsTotal: number;
  rejectedCapexPreserved: number;
  committedSpend: number;
  implementedCount: number;
  approvedCount: number;
  reviewCount: number;
  rejectedCount: number;
}

export function computeDashboardMetrics(
  allDecisions: BusinessDecision[],
  allDocuments: BusinessDocument[],
  scopedDecisions: BusinessDecision[],
  scopedDocuments: BusinessDocument[]
): DashboardMetrics {
  const totalDecisions = scopedDecisions.length;
  const documentsAnalyzed = scopedDocuments.length;
  const uploadedDecisionsCount = allDecisions.filter((d) => !d.isDemo).length;
  const demoDecisionsCount = allDecisions.filter((d) => d.isDemo).length;
  const uploadedDocumentsCount = allDocuments.filter((d) => !d.isDemo).length;
  const demoDocumentsCount = allDocuments.filter((d) => d.isDemo).length;

  const pendingReviews = scopedDecisions.filter(
    (d) => d.status === "Under Review" || d.outcomeStatus === "Pending Review"
  ).length;
  const recordedOutcomes = scopedDecisions.filter(
    (d) => d.outcomeStatus === "Recorded"
  ).length;

  const costSavingsTotal = scopedDecisions
    .filter((d) => d.status !== "Rejected" && d.financialAmountUsd < 0)
    .reduce((acc, d) => acc + Math.abs(d.financialAmountUsd), 0);

  const rejectedCapexPreserved = scopedDecisions
    .filter((d) => d.status === "Rejected" && d.financialAmountUsd > 0)
    .reduce((acc, d) => acc + d.financialAmountUsd, 0);

  const committedSpend = scopedDecisions
    .filter((d) => d.status !== "Rejected" && d.financialAmountUsd > 0)
    .reduce((acc, d) => acc + d.financialAmountUsd, 0);

  const implementedCount = scopedDecisions.filter(
    (d) => d.status === "Implemented"
  ).length;
  const approvedCount = scopedDecisions.filter(
    (d) => d.status === "Approved"
  ).length;
  const reviewCount = scopedDecisions.filter(
    (d) => d.status === "Under Review"
  ).length;
  const rejectedCount = scopedDecisions.filter(
    (d) => d.status === "Rejected"
  ).length;

  return {
    totalDecisions,
    documentsAnalyzed,
    uploadedDecisionsCount,
    demoDecisionsCount,
    uploadedDocumentsCount,
    demoDocumentsCount,
    pendingReviews,
    recordedOutcomes,
    costSavingsTotal,
    rejectedCapexPreserved,
    committedSpend,
    implementedCount,
    approvedCount,
    reviewCount,
    rejectedCount,
  };
}

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) unless it is a pure numeric literal
 * and escape quotes per RFC-4180.
 */
export function sanitizeCsvCell(value: string | number | undefined | null): string {
  const raw = value === undefined || value === null ? "" : String(value);
  const isNegativeNumber = /^-\d+(\.\d+)?$/.test(raw.trim());
  const needsFormulaGuard =
    !isNegativeNumber && /^[=+\-@\t\r]/.test(raw);
  const safe = needsFormulaGuard ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildDecisionsCsv(decisions: BusinessDecision[]): string {
  const headers = [
    "ID",
    "Title",
    "Category",
    "Status",
    "Decision Date",
    "Decision Maker",
    "Department",
    "Business Objective",
    "Rationale",
    "Financial Impact (USD)",
    "Financial Implications",
    "Expected Outcome",
    "Recorded Outcome",
    "Outcome Status",
    "Source Document ID",
    "Source Document Title",
    "Record Origin",
  ];

  const rows = decisions.map((d) =>
    [
      d.id,
      d.title,
      d.category,
      d.status,
      d.decisionDate,
      d.decisionMaker,
      d.department,
      d.businessObjective,
      d.rationale,
      d.financialAmountUsd,
      d.financialImplications,
      d.expectedOutcome,
      d.recordedOutcome || "",
      d.outcomeStatus,
      d.sourceDocumentId,
      d.sourceDocumentTitle,
      d.isDemo ? "Demonstration Record" : "Uploaded Company Record",
    ]
      .map(sanitizeCsvCell)
      .join(",")
  );

  return [headers.map(sanitizeCsvCell).join(","), ...rows].join("\n");
}

export function validatePdfHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}
