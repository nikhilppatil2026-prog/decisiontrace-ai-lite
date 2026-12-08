export type DecisionCategory =
  | "Strategic Decisions"
  | "Financial Decisions"
  | "Procurement Decisions"
  | "Operational Decisions"
  | "Human Resource Decisions"
  | "Marketing Decisions"
  | "Project Management Decisions"
  | "Risk Management Decisions"
  | "Investment Decisions";

export const BUSINESS_DECISION_CATEGORIES: DecisionCategory[] = [
  "Strategic Decisions",
  "Financial Decisions",
  "Procurement Decisions",
  "Operational Decisions",
  "Human Resource Decisions",
  "Marketing Decisions",
  "Project Management Decisions",
  "Risk Management Decisions",
  "Investment Decisions",
];

export type DecisionStatus =
  | "Approved"
  | "Rejected"
  | "Under Review"
  | "Implemented";

export type DocumentType =
  | "Business meeting minutes"
  | "Financial reports"
  | "Supplier quotations"
  | "Purchase orders"
  | "Project proposals"
  | "Business emails"
  | "Operational reports"
  | "Strategy documents";

export const DOCUMENT_TYPES: DocumentType[] = [
  "Business meeting minutes",
  "Financial reports",
  "Supplier quotations",
  "Purchase orders",
  "Project proposals",
  "Business emails",
  "Operational reports",
  "Strategy documents",
];

export interface TimelineMilestone {
  id: string;
  date: string;
  stage:
    | "Proposed"
    | "Evaluated"
    | "Approved"
    | "Rejected"
    | "Process Change"
    | "Outcome Recorded";
  title: string;
  note: string;
  actor: string;
}

export interface BusinessDecision {
  id: string;
  title: string;
  description: string;
  category: DecisionCategory;
  status: DecisionStatus;
  businessObjective: string;
  rationale: string;
  decisionMaker: string;
  department: string;
  alternativesConsidered: string[];
  supportingEvidence: string[];
  financialImplications: string;
  financialAmountUsd: number;
  expectedOutcome: string;
  recordedOutcome?: string;
  outcomeStatus: "Recorded" | "Pending Review" | "Not Applicable (Rejected)";
  missingInformation?: string[];
  dateSource?: "Documented in source" | "Recorded at upload";
  sourceDocumentId: string;
  sourceDocumentTitle: string;
  decisionDate: string;
  risksIdentified: string[];
  suppliers: string[];
  projects: string[];
  milestones: TimelineMilestone[];
  isDemo: boolean;
}

export interface BusinessDocument {
  id: string;
  title: string;
  fileName: string;
  documentType: DocumentType;
  fileFormat: "PDF" | "DOCX" | "TXT" | "XLSX" | "TEXT";
  processingStatus: "Analyzed" | "Processing" | "Failed";
  uploadedAt: string;
  uploadedBy: string;
  summary: string;
  rawExcerpt: string;
  fullText?: string;
  extractedDecisionIds: string[];
  isDemo: boolean;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citedDecisionIds?: string[];
  citedDocumentIds?: string[];
  timestamp: string;
}

export type ActiveTab =
  | "dashboard"
  | "decisions"
  | "documents"
  | "assistant"
  | "graph"
  | "timeline";
