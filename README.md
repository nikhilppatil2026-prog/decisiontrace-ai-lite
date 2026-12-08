# DecisionTrace AI Lite

> **Every Business Decision Has a Story. Never Lose It.**

**DecisionTrace AI Lite** is an enterprise Business & Industry Decision Intelligence Platform designed to help business owners, executives, operations directors, procurement leads, and project teams preserve, understand, trace, and audit the reasoning behind critical organizational decisions.

---

## Core Capabilities

- **User Accounts & Private Workspaces**: Sign in with Google to access a private, cloud-synced workspace backed by Firebase Authentication and Cloud Firestore, keeping each user's uploaded documents, extracted decisions, and outcome reviews saved across sessions and devices.
- **Document Management & Automated Ingestion**: Upload meeting minutes, financial reports, supplier quotations, purchase orders, project proposals, emails, operational reports, and strategy documents (`.pdf`, `.docx`, `.xlsx`, `.xls`, `.csv`, `.txt`, `.md`). Real client-side parsers extract text from TXT/CSV/DOCX (`mammoth`) and spreadsheets (`xlsx`), while PDF files are verified via `%PDF-` header checks and parsed on the server with Gemini multimodal document extraction.
- **AI Decision Extraction**: Extracts structured decision intelligence directly from uploaded records—title, description, business category, approval status, business objective, rationale, decision maker, department, alternatives considered, supporting evidence, financial impact, expected outcome, identified risks, suppliers, and linked projects—distinguishing documented facts from missing information.
- **Decision Registry & CSV Export**: Searchable, filterable corporate decision log across 9 enterprise categories (*Strategic, Financial, Procurement, Operational, Human Resource, Marketing, Project Management, Risk Management, Investment*) with persistent per-user cloud storage, editable post-decision outcome reviews, and formula-safe RFC-4180 CSV export.
- **Grounded AI Assistant**: Conversational Decision Intelligence Analyst grounded strictly in saved company records and uploaded document excerpts, citing source decision IDs (`DEC-xxx`) and document IDs (`DOC-xxx`) while explicitly reporting when supporting evidence is unavailable.
- **Interactive Knowledge Graph**: Radial sector network mapping relationships between decisions, decision makers, departments, projects, suppliers, source documents, business objectives, risks, and outcomes—featuring spring click-to-zoom camera focus, pan/zoom controls, and one-click inspection.
- **Business Timeline**: Chronological audit trail tracing proposals, evaluations, approvals, rejections, process changes, and recorded business outcomes across actual decision and milestone dates.
- **Executive Dashboard**: Real-time metrics calculating total decisions, documents analyzed, pending reviews, recorded outcomes, cost savings, avoided CapEx, and decision activity—with an interactive toggle separating **Apex Manufacturing Solutions** demonstration records from live uploaded company records.

---

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons
- **Authentication & Database**: Firebase Authentication (Google Sign-In) & Cloud Firestore with per-user isolated security rules (`firestore.rules`)
- **Backend Proxy**: Node.js + Express (`server.ts`) hosting Vite in development and static assets in production
- **AI Integration**: `@google/genai` (`gemini-2.5-flash`) invoked exclusively on the server via `/api/extract-decision` and `/api/assistant`
- **Document Parsing**: `mammoth` (DOCX), `xlsx` (Excel/CSV), native `FileReader`/`TextDecoder` (TXT/MD), and server-side Gemini PDF analysis
- **Testing**: Node.js built-in `node:test` runner executed via `tsx --test`

---

## Security & Reliability Safeguards

- **Server-Side API Key Isolation**: `GEMINI_API_KEY` is read exclusively in `server.ts` from environment variables and is never bundled into or exposed to browser code.
- **Input Validation & Payload Limits**: File uploads enforce a 12 MB limit and `%PDF-` magic-byte verification; backend endpoints enforce character/size bounds, MIME checks, base64 format checks, and chat history caps.
- **API Rate Limiting**: Sliding-window per-IP rate limiting protects `/api/extract-decision` and `/api/assistant` endpoints against request flooding.
- **Spreadsheet Export Safety**: CSV export neutralizes leading formula trigger characters (`=`, `+`, `-`, `@`, tab, CR) on text fields while preserving genuine numeric financial amounts.
- **Hardened HTTP Responses**: Express disables `X-Powered-By`, sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`, and catches malformed JSON or oversized payloads with clean JSON responses.
- **Accessibility**: Keyboard-accessible navigation and table rows, skip-to-main-content link, `focus-visible` outlines, `Escape`-key drawer dismissal with focus management, explicit form `<label>` bindings, and screen-reader `role="alert"` / `role="status"` announcements.

---

## Demonstration Data Notice

The built-in sample workspace represents **Apex Manufacturing Solutions** (a fictional precision manufacturing enterprise) covering raw-material supplier selection, rejected CNC machinery CapEx, Line 3 cellular workflow redesign, OEM marketing outreach, and working-capital inventory tension. All sample records are clearly badged as **Demonstration Records** and can be excluded on the Executive Dashboard using the **Uploaded Company Records** filter.

---

## Scripts

```bash
# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Run automated unit tests
npm test

# TypeScript type-check
npm run lint

# Build production bundle
npm run build
```
