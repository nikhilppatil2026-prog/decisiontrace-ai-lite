import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildDecisionsCsv,
  computeDashboardMetrics,
  filterDecisions,
  normalizeCategory,
  normalizeStatus,
  sanitizeCsvCell,
  validatePdfHeader,
} from "../src/utils/decisionUtils.ts";
import {
  DEMO_COMPANY_NAME,
  INITIAL_DEMO_DECISIONS,
  INITIAL_DEMO_DOCUMENTS,
} from "../src/data/demoData.ts";
import { BusinessDecision, BusinessDocument } from "../src/types/decision.ts";

describe("DecisionTrace AI Lite — Core Utilities", () => {
  it("normalizes exact and partial business decision categories", () => {
    assert.equal(
      normalizeCategory("Procurement Decisions"),
      "Procurement Decisions"
    );
    assert.equal(
      normalizeCategory("  investment decisions "),
      "Investment Decisions"
    );
    assert.equal(normalizeCategory("Risk"), "Risk Management Decisions");
    assert.equal(normalizeCategory("Operational workflow"), "Operational Decisions");
    assert.equal(normalizeCategory("Unknown Category"), "Strategic Decisions");
  });

  it("normalizes decision statuses safely", () => {
    assert.equal(normalizeStatus("Approved"), "Approved");
    assert.equal(normalizeStatus("REJECTED by board"), "Rejected");
    assert.equal(normalizeStatus("implemented in Q2"), "Implemented");
    assert.equal(normalizeStatus("Pending Review"), "Under Review");
    assert.equal(normalizeStatus("under review"), "Under Review");
    assert.equal(normalizeStatus(""), "Approved");
  });

  it("filters decisions by search query, category, and status sorted descending by date", () => {
    const filteredAll = filterDecisions(INITIAL_DEMO_DECISIONS, {});
    assert.equal(filteredAll.length, INITIAL_DEMO_DECISIONS.length);
    assert.ok(
      filteredAll[0].decisionDate >= filteredAll[filteredAll.length - 1].decisionDate
    );

    const byQuery = filterDecisions(INITIAL_DEMO_DECISIONS, {
      query: "Precision Alloy",
    });
    assert.deepEqual(
      byQuery.map((d) => d.id),
      ["DEC-006", "DEC-001"]
    );

    const byStatus = filterDecisions(INITIAL_DEMO_DECISIONS, {
      status: "Rejected",
    });
    assert.equal(byStatus.length, 1);
    assert.equal(byStatus[0].id, "DEC-002");

    const byCategory = filterDecisions(INITIAL_DEMO_DECISIONS, {
      category: "Operational Decisions",
    });
    assert.equal(byCategory.length, 1);
    assert.equal(byCategory[0].id, "DEC-003");
  });

  it("computes dashboard metrics accurately separating demo vs uploaded records", () => {
    const uploadedDoc: BusinessDocument = {
      id: "DOC-901",
      title: "Custom Vendor Agreement",
      fileName: "vendor_contract.txt",
      documentType: "Purchase orders",
      fileFormat: "TXT",
      processingStatus: "Analyzed",
      uploadedAt: "2026-09-01",
      uploadedBy: "Operations Manager",
      summary: "Signed supplier contract",
      rawExcerpt: "Approved contract for $50,000",
      extractedDecisionIds: ["DEC-901"],
      isDemo: false,
    };

    const uploadedDecision: BusinessDecision = {
      ...INITIAL_DEMO_DECISIONS[0],
      id: "DEC-901",
      title: "Uploaded Vendor Selection",
      status: "Approved",
      outcomeStatus: "Pending Review",
      financialAmountUsd: 50000,
      sourceDocumentId: "DOC-901",
      sourceDocumentTitle: "Custom Vendor Agreement",
      isDemo: false,
    };

    const allDecisions = [uploadedDecision, ...INITIAL_DEMO_DECISIONS];
    const allDocs = [uploadedDoc, ...INITIAL_DEMO_DOCUMENTS];

    const metricsAll = computeDashboardMetrics(
      allDecisions,
      allDocs,
      allDecisions,
      allDocs
    );

    assert.equal(metricsAll.uploadedDecisionsCount, 1);
    assert.equal(metricsAll.demoDecisionsCount, INITIAL_DEMO_DECISIONS.length);
    assert.equal(metricsAll.uploadedDocumentsCount, 1);
    assert.equal(metricsAll.demoDocumentsCount, INITIAL_DEMO_DOCUMENTS.length);
    assert.equal(metricsAll.totalDecisions, INITIAL_DEMO_DECISIONS.length + 1);
    assert.equal(metricsAll.rejectedCapexPreserved, 1200000);
    assert.equal(metricsAll.costSavingsTotal, 184000 + 109500 + 260000);
    assert.equal(metricsAll.committedSpend, 95000 + 310000 + 50000);

    const metricsUploadedOnly = computeDashboardMetrics(
      allDecisions,
      allDocs,
      [uploadedDecision],
      [uploadedDoc]
    );
    assert.equal(metricsUploadedOnly.totalDecisions, 1);
    assert.equal(metricsUploadedOnly.documentsAnalyzed, 1);
    assert.equal(metricsUploadedOnly.committedSpend, 50000);
  });

  it("neutralizes spreadsheet formula injection while preserving negative numeric amounts and escaping RFC-4180 CSV", () => {
    assert.equal(sanitizeCsvCell(-184000), "-184000");
    assert.equal(sanitizeCsvCell("-42.50"), "-42.50");
    assert.equal(sanitizeCsvCell("=CMD('calc')"), "'=CMD('calc')");
    assert.equal(sanitizeCsvCell("+SUM(A1:A2)"), "'+SUM(A1:A2)");
    assert.equal(sanitizeCsvCell("@HYPERLINK"), "'@HYPERLINK");
    assert.equal(sanitizeCsvCell("-nonNumeric"), "'-nonNumeric");
    assert.equal(sanitizeCsvCell('Q3, "Alpha"'), '"Q3, ""Alpha"""');

    const csv = buildDecisionsCsv([INITIAL_DEMO_DECISIONS[0]]);
    const lines = csv.split("\n");
    assert.equal(lines.length, 2);
    assert.ok(lines[0].startsWith("ID,Title,Category,Status,Decision Date"));
    assert.ok(lines[1].includes("DEC-001"));
    assert.ok(lines[1].includes("-184000"));
    assert.ok(lines[1].includes("Demonstration Record"));
  });

  it("validates PDF %PDF- magic bytes header", () => {
    const validPdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e]);
    const invalidBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14]);
    const tooShort = new Uint8Array([0x25, 0x50, 0x44]);

    assert.equal(validatePdfHeader(validPdf), true);
    assert.equal(validatePdfHeader(invalidBytes), false);
    assert.equal(validatePdfHeader(tooShort), false);
  });

  it("maintains referential integrity across Apex Manufacturing Solutions demo dataset", () => {
    assert.equal(DEMO_COMPANY_NAME, "Apex Manufacturing Solutions");
    assert.ok(INITIAL_DEMO_DECISIONS.length >= 4);
    assert.ok(INITIAL_DEMO_DOCUMENTS.length >= 4);

    const docIds = new Set(INITIAL_DEMO_DOCUMENTS.map((d) => d.id));
    for (const decision of INITIAL_DEMO_DECISIONS) {
      assert.equal(decision.isDemo, true);
      assert.ok(
        docIds.has(decision.sourceDocumentId),
        `Missing source document ${decision.sourceDocumentId} for ${decision.id}`
      );
    }
  });
});
