import React, { useRef, useState } from "react";
import {
  Upload,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Sparkles,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import {
  BusinessDecision,
  BusinessDocument,
  DOCUMENT_TYPES,
  DocumentType,
} from "../types/decision";
import { parseBusinessFile, ParsedUploadPayload } from "../utils/fileParser";
import { normalizeCategory, normalizeStatus } from "../utils/decisionUtils";
import { formatShortDate } from "./StatusIndicator";

interface DocumentsViewProps {
  documents: BusinessDocument[];
  decisions: BusinessDecision[];
  currentUserName?: string;
  onAddDocumentAndDecisions: (
    doc: BusinessDocument,
    newDecisions: BusinessDecision[]
  ) => Promise<void> | void;
  onRemoveDocument?: (docId: string) => Promise<void> | void;
  onSelectDecision: (decision: BusinessDecision) => void;
}

const SAMPLE_MEMO_TEXT = `OPERATIONS & PROCUREMENT REVIEW MINUTES — JULY 2026
Company: Apex Manufacturing Solutions (Plant A)
Attendees: Elena Vance (VP Procurement), David Chen (Director of Operations), Marcus Sterling (CFO)

Topic 1: Packaging Line Automation & Stretch-Wrapper Replacement
Current pallet wrapper #2 experienced 4 mechanical breakdowns in Q2, creating $18,400 in shipping rework and delayed carrier pickups. 
Proposal: Purchase a semi-automatic orbital stretch-wrapper from PackTech Industrial for $44,000 (replacing manual hand-wrapping backup).
Alternatives considered:
- Rebuild existing 11-year-old wrapper for $19,500 (rejected due to obsolete PLC spare parts).
- Lease unit at $1,450/month for 36 months (rejected because outright purchase yields lower total cost over 5 years).
Decision: Approved by Marcus Sterling and David Chen. Target objective: Eliminate carrier detention fees ($1,900/month) and achieve 14-month payback.
Risks noted: 3-week equipment delivery lead time; requires 2-hour operator safety certification.`;

interface ExtractedApiDecision {
  title: string;
  description: string;
  category: string;
  status: string;
  decisionDate?: string;
  businessObjective: string;
  rationale: string;
  decisionMaker: string;
  department: string;
  alternativesConsidered: string[];
  supportingEvidence: string[];
  financialImplications: string;
  financialAmountUsd: number;
  expectedOutcome: string;
  missingInformation?: string[];
  risksIdentified: string[];
  suppliers: string[];
  projects: string[];
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  decisions,
  currentUserName,
  onAddDocumentAndDecisions,
  onRemoveDocument,
  onSelectDecision,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputMode, setInputMode] = useState<"upload" | "paste">("upload");
  const [documentType, setDocumentType] = useState<DocumentType>(
    "Business meeting minutes"
  );
  const [customTitle, setCustomTitle] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [parsedFile, setParsedFile] = useState<ParsedUploadPayload | null>(
    null
  );
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pendingDocName, setPendingDocName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);
  const [docGraphicError, setDocGraphicError] = useState(false);

  const processSelectedFile = async (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const parsed = await parseBusinessFile(file);
      setParsedFile(parsed);
      if (!customTitle.trim()) {
        setCustomTitle(
          file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ")
        );
      }
    } catch (err: unknown) {
      setParsedFile(null);
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to parse uploaded file."
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleDropFile = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const isUpload = inputMode === "upload";
    if (isUpload && !parsedFile) {
      setErrorMsg("Please select a PDF, DOCX, TXT, or XLSX business file.");
      return;
    }
    if (!isUpload && !pastedText.trim()) {
      setErrorMsg("Please paste business text or load the sample memo.");
      return;
    }

    const fileName = isUpload
      ? parsedFile!.fileName
      : `${(customTitle.trim() || "Pasted_Business_Record").replace(/\s+/g, "_")}.txt`;
    const docTitle =
      customTitle.trim() ||
      (isUpload ? parsedFile!.fileName : "Submitted Business Record");

    setIsAnalyzing(true);
    setPendingDocName(docTitle);

    try {
      const res = await fetch("/api/extract-decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName,
          documentType,
          mimeType: isUpload ? parsedFile!.mimeType : "text/plain",
          textContent: isUpload ? parsedFile!.textContent : pastedText.trim(),
          base64Data: isUpload ? parsedFile!.base64Data : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Document extraction failed.");
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const maxDocNum = documents.reduce((max, d) => {
        const n = parseInt(d.id.replace(/\D/g, ""), 10);
        return Number.isFinite(n) ? Math.max(max, n) : max;
      }, 100);
      const newDocId = `DOC-${maxDocNum + 1}`;

      const extractedList: ExtractedApiDecision[] = Array.isArray(
        data.decisions
      )
        ? data.decisions
        : [];

      if (extractedList.length === 0) {
        throw new Error(
          "No explicit business decisions were detected in this document. Try uploading meeting minutes, proposals, or strategy memos with clear decisions."
        );
      }

      const maxDecNum = decisions.reduce((max, d) => {
        const n = parseInt(d.id.replace(/\D/g, ""), 10);
        return Number.isFinite(n) ? Math.max(max, n) : max;
      }, 6);

      const createdDecisions: BusinessDecision[] = extractedList.map(
        (item, idx) => {
          const id = `DEC-${String(maxDecNum + 1 + idx).padStart(3, "0")}`;
          const status = normalizeStatus(item.status || "Approved");
          const rawDate = (item.decisionDate || "").trim();
          const hasValidDocDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate);
          const resolvedDate = hasValidDocDate ? rawDate : todayIso;

          return {
            id,
            title: item.title || "Extracted Business Decision",
            description: item.description || "Not documented in source",
            category: normalizeCategory(item.category || "Strategic Decisions"),
            status,
            businessObjective:
              item.businessObjective || "Not documented in source",
            rationale: item.rationale || "Not documented in source",
            decisionMaker: item.decisionMaker || "Not documented in source",
            department: item.department || "Executive & Operations",
            alternativesConsidered: Array.isArray(item.alternativesConsidered)
              ? item.alternativesConsidered
              : [],
            supportingEvidence: Array.isArray(item.supportingEvidence)
              ? item.supportingEvidence
              : [],
            financialImplications:
              item.financialImplications || "Not documented in source",
            financialAmountUsd: Number(item.financialAmountUsd) || 0,
            expectedOutcome: item.expectedOutcome || "Not documented in source",
            outcomeStatus:
              status === "Rejected"
                ? "Not Applicable (Rejected)"
                : "Pending Review",
            missingInformation: Array.isArray(item.missingInformation)
              ? item.missingInformation
              : [],
            dateSource: hasValidDocDate
              ? "Documented in source"
              : "Recorded at upload",
            sourceDocumentId: newDocId,
            sourceDocumentTitle: docTitle,
            decisionDate: resolvedDate,
            risksIdentified: Array.isArray(item.risksIdentified)
              ? item.risksIdentified
              : [],
            suppliers: Array.isArray(item.suppliers) ? item.suppliers : [],
            projects: Array.isArray(item.projects) ? item.projects : [],
            milestones: [
              {
                id: `MS-${id}-1`,
                date: resolvedDate,
                stage: status === "Rejected" ? "Rejected" : "Approved",
                title: `Decision Extracted from ${docTitle}`,
                note: item.rationale || item.description,
                actor: item.decisionMaker || "Document Source",
              },
            ],
            isDemo: false,
          };
        }
      );

      const fullExtractedText = isUpload
        ? parsedFile!.textContent || data.extractedTextExcerpt || ""
        : pastedText.trim();

      const excerptText =
        (data.extractedTextExcerpt && data.extractedTextExcerpt.trim()) ||
        (isUpload ? parsedFile!.previewText : pastedText.trim().slice(0, 600));

      const newDocument: BusinessDocument = {
        id: newDocId,
        title: docTitle,
        fileName,
        documentType,
        fileFormat: isUpload ? parsedFile!.fileFormat : "TEXT",
        processingStatus: "Analyzed",
        uploadedAt: todayIso,
        uploadedBy: currentUserName || "Workspace User",
        summary:
          data.documentSummary ||
          "Business record analyzed with AI decision extraction.",
        rawExcerpt: excerptText.slice(0, 600),
        fullText: fullExtractedText.slice(0, 8000),
        extractedDecisionIds: createdDecisions.map((d) => d.id),
        isDemo: false,
      };

      await onAddDocumentAndDecisions(newDocument, createdDecisions);
      setSuccessMsg(
        `Extracted ${createdDecisions.length} business decision${
          createdDecisions.length > 1 ? "s" : ""
        } from "${docTitle}" and saved to your account.`
      );
      setParsedFile(null);
      setCustomTitle("");
      setPastedText("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to complete AI decision extraction.";
      setErrorMsg(msg);

      // Retain a Failed document entry so extraction errors are transparent and auditable
      const todayIso = new Date().toISOString().slice(0, 10);
      const maxDocNum = documents.reduce((max, d) => {
        const n = parseInt(d.id.replace(/\D/g, ""), 10);
        return Number.isFinite(n) ? Math.max(max, n) : max;
      }, 100);
      const failedDoc: BusinessDocument = {
        id: `DOC-${maxDocNum + 1}`,
        title: docTitle,
        fileName,
        documentType,
        fileFormat: isUpload ? parsedFile!.fileFormat : "TEXT",
        processingStatus: "Failed",
        uploadedAt: todayIso,
        uploadedBy: currentUserName || "Workspace User",
        summary: `Extraction failed: ${msg}`,
        rawExcerpt: isUpload
          ? parsedFile!.previewText
          : pastedText.trim().slice(0, 420),
        fullText: isUpload
          ? parsedFile!.textContent?.slice(0, 8000)
          : pastedText.trim().slice(0, 8000),
        extractedDecisionIds: [],
        isDemo: false,
      };
      try {
        await onAddDocumentAndDecisions(failedDoc, []);
      } catch {
        // Keep original extraction error message visible if saving failed record also fails
      }
    } finally {
      setIsAnalyzing(false);
      setPendingDocName(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: AI Extraction Studio */}
      <section className="lg:col-span-5 bg-[#121826]/80 backdrop-blur-md border border-white/10 rounded-xl p-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            AI Decision Extraction
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload corporate files or paste meeting notes to extract structured
            rationale, evidence, and financial impact
          </p>
        </div>

        {/* Visual Pipeline Graphic */}
        <div className="mt-4 rounded-lg overflow-hidden border border-white/10 bg-[#0D131F] h-40 relative">
          {!docGraphicError ? (
            <>
              <img
                src="/src/assets/images/document_analysis_graphic_1796710523814.jpg"
                alt="Corporate financial reports, blueprints, and meeting minutes transforming into structured decision records"
                referrerPolicy="no-referrer"
                onError={() => setDocGraphicError(true)}
                className="w-full h-full object-cover opacity-85 brightness-95"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-tr from-[#0B101B]/65 via-indigo-500/10 to-cyan-400/10 pointer-events-none"
              />
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-r from-slate-900 to-indigo-950 text-slate-200 p-4">
              <FileText className="w-7 h-7 text-cyan-400 mb-1.5" />
              <span className="text-xs font-medium">
                Document-to-Decision Extraction Engine
              </span>
            </div>
          )}
        </div>

        {/* Mode Switcher with layoutId */}
        <div className="mt-4 inline-flex items-center gap-1 p-1 bg-black/40 border border-white/[0.07] rounded-md w-full">
          {(["upload", "paste"] as const).map((mode) => {
            const active = inputMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setInputMode(mode);
                  setErrorMsg(null);
                }}
                className={`relative flex-1 py-1.5 px-3 text-xs font-medium rounded-sm transition-colors ${
                  active ? "text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="flowDocModePill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-sm bg-white/[0.12] border border-white/15"
                  />
                )}
                <span className="relative z-10">
                  {mode === "upload"
                    ? "Upload File (PDF / DOCX / XLSX / TXT)"
                    : "Paste Business Text"}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAnalyze} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="doc-category-select"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Document Category
            </label>
            <select
              id="doc-category-select"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              className="w-full rounded-md border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              {DOCUMENT_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="doc-title-input"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Document Title
            </label>
            <input
              id="doc-title-input"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g., Q3 Supplier Bid Review or CapEx Committee Notes"
              className="w-full rounded-md border border-white/15 bg-black/35 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {inputMode === "upload" ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,.csv,.xlsx,.xls,.eml"
                onChange={handleFileChange}
                className="hidden"
                id="business-doc-upload"
              />
              <label
                htmlFor="business-doc-upload"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleDropFile}
                className={`flex flex-col items-center justify-center border border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  isDraggingFile
                    ? "border-cyan-400 bg-cyan-500/15"
                    : "border-white/20 hover:border-cyan-400/60 bg-black/25 hover:bg-cyan-500/[0.06]"
                }`}
              >
                <Upload className="w-6 h-6 text-cyan-300 mb-2" />
                <span className="text-xs font-medium text-white">
                  {parsedFile
                    ? parsedFile.fileName
                    : "Drop file or click to select PDF, DOCX, TXT, CSV, or XLSX"}
                </span>
                <span className="text-xs text-slate-400 mt-1">
                  Meeting minutes, financial reports, quotations, POs, or
                  strategy memos (max 12 MB)
                </span>
              </label>

              {parsedFile && (
                <div className="mt-2.5 p-3 bg-black/35 border border-white/10 rounded-md text-xs text-slate-300">
                  <div className="font-mono text-cyan-300 font-medium">
                    Ready ({parsedFile.fileFormat})
                  </div>
                  <p className="mt-1 line-clamp-3">{parsedFile.previewText}</p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="doc-paste-textarea"
                  className="text-xs font-medium text-slate-300"
                >
                  Business Record Content
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPastedText(SAMPLE_MEMO_TEXT);
                    if (!customTitle.trim()) {
                      setCustomTitle(
                        "Plant A Packaging Automation & Stretch-Wrapper Approval"
                      );
                    }
                  }}
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
                >
                  Load Sample Memo
                </button>
              </div>
              <textarea
                id="doc-paste-textarea"
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste business meeting minutes, supplier quotation email, operational report, or project proposal..."
                className="w-full rounded-md border border-white/15 bg-black/35 px-3 py-2 text-xs text-white leading-relaxed placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-md bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-2 p-3 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 hover:from-cyan-200 hover:to-indigo-200 disabled:opacity-60 rounded-md transition-all shadow-[0_0_24px_-6px_rgba(56,189,248,0.45)]"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing Document with Gemini AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Extract Business Decisions</span>
              </>
            )}
          </button>
        </form>
      </section>

      {/* Right: Repository Table */}
      <section className="lg:col-span-7 bg-[#121826]/80 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Analyzed Document Repository
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Source corporate documents linked to extracted business decisions
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {documents.length} documents
          </span>
        </div>

        <div className="divide-y divide-white/[0.07]">
          {isAnalyzing && pendingDocName && (
            <div className="p-4 bg-cyan-500/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-300 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-cyan-300">
                    Processing · Extracting Decisions
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {pendingDocName}
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium text-cyan-300">
                Processing
              </span>
            </div>
          )}

          {documents.map((doc) => {
            const linkedDecisions = decisions.filter((d) =>
              doc.extractedDecisionIds.includes(d.id)
            );
            const isExpanded = expandedDocId === doc.id;
            const statusLabel = doc.processingStatus || "Analyzed";

            return (
              <div
                key={doc.id}
                className="p-4 hover:bg-white/[0.04] transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-md bg-white/[0.07] border border-white/10 text-slate-300 shrink-0">
                      {doc.fileFormat === "XLSX" ? (
                        <FileSpreadsheet className="w-4 h-4 text-cyan-300" />
                      ) : (
                        <FileText className="w-4 h-4 text-sky-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono">
                        <span className="text-slate-200">{doc.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.fileFormat}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{doc.documentType}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-sans font-medium ${
                            statusLabel === "Analyzed"
                              ? "text-emerald-300"
                              : statusLabel === "Failed"
                              ? "text-rose-300"
                              : "text-amber-300"
                          }`}
                        >
                          {statusLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-sans font-medium ${
                            doc.isDemo ? "text-cyan-300" : "text-sky-300"
                          }`}
                        >
                          {doc.isDemo
                            ? "Demonstration Record"
                            : "Uploaded Record"}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-white">
                        {doc.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                        {doc.summary}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <span>By {doc.uploadedBy}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatShortDate(doc.uploadedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDocId(isExpanded ? null : doc.id)
                      }
                      className="text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                    >
                      {isExpanded ? "Hide Text" : "Inspect Text"}
                    </button>
                    {!doc.isDemo && onRemoveDocument && (
                      <button
                        type="button"
                        onClick={() => onRemoveDocument(doc.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                        aria-label={`Remove uploaded document ${doc.title}`}
                        title="Remove uploaded document and its extracted decisions"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 ml-11 p-3 bg-black/35 border border-white/10 rounded-md text-xs text-slate-300 space-y-2">
                    <div className="font-medium text-slate-400">
                      Extracted Source Text ({doc.fileName})
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap">
                      {doc.fullText || doc.rawExcerpt}
                    </p>
                  </div>
                )}

                {linkedDecisions.length > 0 && (
                  <div className="mt-3 ml-11 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-400">Linked Decisions:</span>
                    {linkedDecisions.map((ld) => (
                      <button
                        key={ld.id}
                        type="button"
                        onClick={() => onSelectDecision(ld)}
                        className="text-sky-300 hover:text-cyan-200 hover:underline font-medium text-left"
                      >
                        {ld.id}: {ld.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
