import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_CHARS = 120_000;
const MAX_PDF_BASE64_CHARS = 16_000_000; // ~12 MB binary PDF
const MAX_QUESTION_CHARS = 2_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

const requestBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  // Evict expired buckets periodically to keep memory bounded
  if (requestBuckets.size > 500) {
    for (const [k, v] of requestBuckets.entries()) {
      if (v.resetAt <= now) requestBuckets.delete(k);
    }
  }
  const existing = requestBuckets.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    requestBuckets.set(clientKey, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }
  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  existing.count += 1;
  return true;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please set your Gemini API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function parseGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const rawErr = err as { message?: string; status?: number };
  let status = rawErr?.status && rawErr.status >= 400 && rawErr.status < 600 ? rawErr.status : 500;
  let message = rawErr?.message || "Unexpected Gemini API error.";

  if (typeof message === "string" && message.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(message);
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
      if (parsed?.error?.code && typeof parsed.error.code === "number") {
        status = parsed.error.code;
      }
    } catch {
      // Keep original message if not JSON
    }
  }

  if (status === 400 || status === 403) {
    if (/api[_ ]?key|permission/i.test(message)) {
      message =
        "Gemini API authentication failed. Verify your key in Settings > Secrets.";
    }
  } else if (status === 429) {
    message =
      "AI service rate limit reached. Please wait a moment and try again.";
  }

  return { status, message };
}

function parseModelJsonResponse(rawText: string | undefined): Record<string, unknown> {
  const cleaned = (rawText ?? "{}")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");
  return JSON.parse(cleaned) as Record<string, unknown>;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const { status } = parseGeminiErrorMessage(err);
      const isTransient = status === 429 || status === 500 || status === 503;
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = 800 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

const BUSINESS_CATEGORIES = [
  "Strategic Decisions",
  "Financial Decisions",
  "Procurement Decisions",
  "Operational Decisions",
  "Human Resource Decisions",
  "Marketing Decisions",
  "Project Management Decisions",
  "Risk Management Decisions",
  "Investment Decisions",
] as const;

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Baseline security headers (preserving iframe embedding for preview)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()"
    );
    next();
  });

  app.use(express.json({ limit: "20mb" }));

  // Clean JSON error handling for malformed or oversized request bodies
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err && typeof err === "object") {
        const httpErr = err as { status?: number; type?: string };
        if (httpErr.type === "entity.too.large" || httpErr.status === 413) {
          res.status(413).json({
            error: "Request payload exceeds the maximum allowed size.",
          });
          return;
        }
        if (httpErr.status === 400) {
          res.status(400).json({ error: "Invalid JSON request payload." });
          return;
        }
      }
      next(err);
    }
  );

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "decisiontrace-ai-lite" });
  });

  app.post("/api/extract-decision", async (req, res) => {
    try {
      const clientIp = req.ip || "unknown";
      if (!checkRateLimit(clientIp)) {
        res.status(429).json({
          error: "Too many AI requests. Please wait a minute before retrying.",
        });
        return;
      }

      if (!req.body || typeof req.body !== "object") {
        res.status(400).json({ error: "Invalid request payload." });
        return;
      }

      const { fileName, documentType, mimeType, textContent, base64Data } =
        req.body as {
          fileName?: unknown;
          documentType?: unknown;
          mimeType?: unknown;
          textContent?: unknown;
          base64Data?: unknown;
        };

      const safeText =
        typeof textContent === "string"
          ? textContent.slice(0, MAX_TEXT_CHARS)
          : "";
      const safeBase64 = typeof base64Data === "string" ? base64Data.trim() : "";
      const safeFileName =
        typeof fileName === "string"
          ? fileName.replace(/[\r\n]/g, " ").slice(0, 255)
          : "Untitled Business Document";
      const safeDocType =
        typeof documentType === "string"
          ? documentType.replace(/[\r\n]/g, " ").slice(0, 100)
          : "Business Record";

      if (!safeText.trim() && !safeBase64) {
        res.status(400).json({
          error: "Please provide document text or upload a supported file.",
        });
        return;
      }

      if (safeBase64) {
        if (mimeType !== "application/pdf") {
          res.status(400).json({
            error: "Binary uploads are only supported for PDF documents.",
          });
          return;
        }
        if (
          safeBase64.length > MAX_PDF_BASE64_CHARS ||
          !/^[A-Za-z0-9+/=]+$/.test(safeBase64)
        ) {
          res.status(400).json({
            error: "Uploaded PDF data is invalid or exceeds size limits.",
          });
          return;
        }
      }

      const ai = getAiClient();

      const promptText = `Analyze the attached business document and extract all distinct business decisions documented within it.
Document Name: ${safeFileName || "Untitled Business Document"}
Document Type: ${safeDocType || "Business Record"}

Strict Grounding & Provenance Rules:
1. Extract ONLY facts, dates, figures, stakeholders, risks, and rationale explicitly documented in the source.
2. NEVER invent or extrapolate unsupported financial impacts, alternatives, decision makers, or expected outcomes.
3. If any required field is NOT explicitly documented in the source text, set that string field to exactly "Not documented in source" (or [] for list fields) AND list the missing field name inside "missingInformation" (e.g., "Alternatives considered", "Financial implications", "Expected business outcome", "Decision maker", "Decision date").
4. For "extractedTextExcerpt", transcribe or extract the key verbatim text passages from the document (up to 1500 characters) so the record retains verifiable source text—especially important for PDF uploads.
5. For "decisionDate", return the explicitly documented date in YYYY-MM-DD format if present in the document, or "" if no date is documented.
6. Categorize each decision into exactly one of: ${BUSINESS_CATEGORIES.join(", ")}.
7. Set status to one of: "Approved", "Rejected", "Under Review", or "Implemented" based strictly on the document.
8. For financialAmountUsd, provide the documented net financial cost/savings/budget in USD as a positive or negative number (e.g., 95000 for $95,000 budget, -184000 for $184,000 cost reduction, or 0 if no specific USD figure is documented).`;

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (safeBase64 && mimeType === "application/pdf") {
        parts.push({
          inlineData: {
            mimeType: "application/pdf",
            data: safeBase64,
          },
        });
        parts.push({ text: promptText });
      } else {
        parts.push({
          text: `${promptText}\n\n--- DOCUMENT CONTENT START ---\n${safeText}\n--- DOCUMENT CONTENT END ---`,
        });
      }

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: { parts },
          config: {
            systemInstruction:
              "You are an enterprise business decision analyst. Extract structured, factual decision records from corporate documents. Strictly separate documented facts from missing information without fabricating evidence.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                documentSummary: {
                  type: Type.STRING,
                  description:
                    "A concise 2-3 sentence factual summary of the uploaded business document.",
                },
                extractedTextExcerpt: {
                  type: Type.STRING,
                  description:
                    "Key verbatim text extracted from the document (up to 1500 characters) for archival and search.",
                },
                decisions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      category: { type: Type.STRING },
                      status: { type: Type.STRING },
                      decisionDate: { type: Type.STRING },
                      businessObjective: { type: Type.STRING },
                      rationale: { type: Type.STRING },
                      decisionMaker: { type: Type.STRING },
                      department: { type: Type.STRING },
                      alternativesConsidered: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      supportingEvidence: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      financialImplications: { type: Type.STRING },
                      financialAmountUsd: { type: Type.NUMBER },
                      expectedOutcome: { type: Type.STRING },
                      missingInformation: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      risksIdentified: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      suppliers: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      projects: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      "title",
                      "description",
                      "category",
                      "status",
                      "decisionDate",
                      "businessObjective",
                      "rationale",
                      "decisionMaker",
                      "department",
                      "alternativesConsidered",
                      "supportingEvidence",
                      "financialImplications",
                      "financialAmountUsd",
                      "expectedOutcome",
                      "missingInformation",
                      "risksIdentified",
                      "suppliers",
                      "projects",
                    ],
                  },
                },
              },
              required: [
                "documentSummary",
                "extractedTextExcerpt",
                "decisions",
              ],
            },
          },
        })
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = parseModelJsonResponse(response.text);
      } catch {
        res.status(502).json({
          error:
            "AI extractor returned an unreadable response format. Please retry.",
        });
        return;
      }
      res.json(parsed);
    } catch (error: unknown) {
      console.error("Error in /api/extract-decision:", error);
      const { status, message } = parseGeminiErrorMessage(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/assistant", async (req, res) => {
    try {
      const clientIp = req.ip || "unknown";
      if (!checkRateLimit(clientIp)) {
        res.status(429).json({
          error: "Too many AI requests. Please wait a minute before retrying.",
        });
        return;
      }

      if (!req.body || typeof req.body !== "object") {
        res.status(400).json({ error: "Invalid request payload." });
        return;
      }

      const { question, history, decisions, documents } = req.body as {
        question?: unknown;
        history?: unknown;
        decisions?: unknown;
        documents?: unknown;
      };

      const safeQuestion = typeof question === "string" ? question.trim() : "";
      if (!safeQuestion) {
        res.status(400).json({ error: "Question cannot be empty." });
        return;
      }
      if (safeQuestion.length > MAX_QUESTION_CHARS) {
        res.status(400).json({
          error: `Question must be under ${MAX_QUESTION_CHARS} characters.`,
        });
        return;
      }

      const safeDecisions = Array.isArray(decisions)
        ? (decisions.slice(0, 120) as Array<Record<string, unknown>>)
        : [];
      const safeDocuments = Array.isArray(documents)
        ? (documents.slice(0, 120) as Array<Record<string, unknown>>)
        : [];
      const safeHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .filter(
              (m): m is { role: "user" | "assistant"; content: string } =>
                Boolean(m) &&
                typeof m === "object" &&
                ((m as { role?: unknown }).role === "user" ||
                  (m as { role?: unknown }).role === "assistant") &&
                typeof (m as { content?: unknown }).content === "string"
            )
            .map((m) => ({
              role: m.role,
              content: m.content.slice(0, 4000),
            }))
        : [];

      const ai = getAiClient();

      const contextPayload = JSON.stringify(
        {
          savedDecisions: safeDecisions.map((d) => ({
            id: d.id,
            title: d.title,
            category: d.category,
            status: d.status,
            decisionDate: d.decisionDate,
            decisionMaker: d.decisionMaker,
            department: d.department,
            businessObjective: d.businessObjective,
            rationale: d.rationale,
            alternativesConsidered: d.alternativesConsidered,
            supportingEvidence: d.supportingEvidence,
            financialImplications: d.financialImplications,
            expectedOutcome: d.expectedOutcome,
            recordedOutcome: d.recordedOutcome,
            missingInformation: d.missingInformation,
            sourceDocumentId: d.sourceDocumentId,
            sourceDocumentTitle: d.sourceDocumentTitle,
            recordOrigin: d.isDemo
              ? "Demonstration Record (Apex Manufacturing Solutions)"
              : "User-Uploaded Company Record",
          })),
          sourceDocuments: safeDocuments.map((doc) => ({
            id: doc.id,
            title: doc.title,
            fileName: doc.fileName,
            documentType: doc.documentType,
            uploadedAt: doc.uploadedAt,
            processingStatus: doc.processingStatus,
            summary: doc.summary,
            extractedContent:
              typeof doc.fullText === "string" && doc.fullText.length > 0
                ? doc.fullText.slice(0, 3500)
                : doc.rawExcerpt,
            recordOrigin: doc.isDemo
              ? "Demonstration Document"
              : "User-Uploaded Document",
          })),
        },
        null,
        2
      );

      const conversationHistory = safeHistory
        .map(
          (m) =>
            `${m.role === "user" ? "Executive User" : "DecisionTrace Analyst"}: ${m.content}`
        )
        .join("\n\n");

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Workspace Decision & Document Records (JSON):\n${contextPayload}\n\n${
            conversationHistory
              ? `Prior Conversation:\n${conversationHistory}\n\n`
              : ""
          }Current Question: ${safeQuestion}`,
          config: {
            systemInstruction: `You are the DecisionTrace AI Lite Business Intelligence Analyst.
Answer questions strictly using the supplied savedDecisions and sourceDocuments records.
Rules:
1. Always cite exact Decision IDs (e.g., DEC-001) AND Source Document IDs/titles (e.g., DOC-101: Q1 Raw Material Supplier Bid Comparison & Audit) in your answer and return them in citedDecisionIds and citedDocumentIds.
2. Explicitly state whether referenced records are User-Uploaded Company Records or Demonstration Records (Apex Manufacturing Solutions).
3. NEVER invent facts, figures, timelines, or outcomes not present in the provided records.
4. If evidence to answer the question (or part of it) is missing or unavailable in the stored documents and decisions, clearly state: "Evidence unavailable in current records" and specify what is missing.
5. If comparing conflicting decisions, cite both records side-by-side.`,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                answer: {
                  type: Type.STRING,
                  description:
                    "Factual, grounded answer citing Decision IDs, Source Document IDs/titles, and clearly noting unavailable evidence.",
                },
                citedDecisionIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    "Exact Decision IDs (e.g., DEC-001) referenced in the answer.",
                },
                citedDocumentIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    "Exact Document IDs (e.g., DOC-101) referenced in the answer.",
                },
              },
              required: ["answer", "citedDecisionIds", "citedDocumentIds"],
            },
          },
        })
      );

      let parsed: Record<string, unknown>;
      try {
        parsed = parseModelJsonResponse(response.text);
      } catch {
        res.status(502).json({
          error:
            "AI assistant returned an unreadable response format. Please retry.",
        });
        return;
      }
      res.json(parsed);
    } catch (error: unknown) {
      console.error("Error in /api/assistant:", error);
      const { status, message } = parseGeminiErrorMessage(error);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DecisionTrace AI Lite server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
