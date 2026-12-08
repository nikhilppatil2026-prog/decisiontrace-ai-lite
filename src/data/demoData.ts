import { BusinessDecision, BusinessDocument } from "../types/decision";

export const DEMO_COMPANY_NAME = "Apex Manufacturing Solutions";

export const INITIAL_DEMO_DOCUMENTS: BusinessDocument[] = [
  {
    id: "DOC-101",
    title: "Q1 Raw Material Supplier Bid Comparison & Audit",
    fileName: "Supplier_Quotation_Grade304_Comparison_2026.xlsx",
    documentType: "Supplier quotations",
    fileFormat: "XLSX",
    processingStatus: "Analyzed",
    uploadedAt: "2026-02-14",
    uploadedBy: "Elena Vance (VP of Procurement)",
    summary:
      "Comparative vendor quotation matrix evaluating Precision Alloy Corp (Supplier ABC), Nordic Steel Supply, and Continental Metals across unit pricing, ISO 9001 metallurgical tolerances, and 12-month lead-time reliability.",
    rawExcerpt:
      "Vendor ABC (Precision Alloy Corp) quoted $3.82/kg for Grade-304 stainless bar stock with a 7-day guaranteed SLA and 1.1% historical defect rate, beating incumbent Apex Metals Depot ($4.18/kg, 14% late-delivery variance).",
    extractedDecisionIds: ["DEC-001"],
    isDemo: true,
  },
  {
    id: "DOC-102",
    title: "Capital Allocation Committee Minutes — Project Alpha Review",
    fileName: "CapEx_Committee_Minutes_Project_Alpha.pdf",
    documentType: "Business meeting minutes",
    fileFormat: "PDF",
    processingStatus: "Analyzed",
    uploadedAt: "2026-03-08",
    uploadedBy: "Marcus Sterling (Chief Financial Officer)",
    summary:
      "Formal board and finance committee minutes reviewing the $1.2M Project Alpha Automated 5-Axis CNC Line Expansion proposal, including payback horizon sensitivity and existing Plant B capacity utilization.",
    rawExcerpt:
      "Motion to approve $1,200,000 CapEx for Project Alpha was rejected 4-1. Payback period reached 41 months under 7.8% debt financing while Plant B CNC utilization averaged 68%. Approved $210,000 retrofit feasibility study instead.",
    extractedDecisionIds: ["DEC-002"],
    isDemo: true,
  },
  {
    id: "DOC-103",
    title: "Plant B Line 3 Workflow & Bottleneck Operational Audit",
    fileName: "Operations_Line3_Workflow_Redesign_Report.docx",
    documentType: "Operational reports",
    fileFormat: "DOCX",
    processingStatus: "Analyzed",
    uploadedAt: "2026-04-19",
    uploadedBy: "David Chen (Director of Plant Operations)",
    summary:
      "Six-week time-motion and WIP bottleneck study of Assembly Line 3 documenting excessive material handling delays and recommending conversion from batch-and-queue to cellular pull-flow stations.",
    rawExcerpt:
      "Batch-and-queue handoffs created 22% WIP wait time and $46,000/quarter in weekend overtime. Reconfiguring into 4 U-shaped pull cells requires $38,500 in modular tooling and is projected to cut cycle time by 15-20%.",
    extractedDecisionIds: ["DEC-003"],
    isDemo: true,
  },
  {
    id: "DOC-104",
    title: "Q3 OEM Mid-Market Outreach & Trade Expo Proposal",
    fileName: "Q3_Industrial_OEM_Campaign_Proposal.pdf",
    documentType: "Project proposals",
    fileFormat: "PDF",
    processingStatus: "Analyzed",
    uploadedAt: "2026-06-11",
    uploadedBy: "Priya Nair (Head of Industrial Marketing)",
    summary:
      "Commercial growth proposal requesting $95,000 for targeted OEM engineering outreach, technical whitepapers, and booth presence at the Midwest Precision Manufacturing Expo.",
    rawExcerpt:
      "Requested $95,000 budget targeting 45 qualified mid-market OEM RFQs within 120 days. Broad programmatic search ads rejected due to 1.2% industrial conversion rate in prior fiscal year.",
    extractedDecisionIds: ["DEC-004"],
    isDemo: true,
  },
  {
    id: "DOC-105",
    title: "H1 Supply Continuity & Working Capital Strategy Memos",
    fileName: "Executive_Inventory_Working_Capital_Memos.txt",
    documentType: "Strategy documents",
    fileFormat: "TXT",
    processingStatus: "Analyzed",
    uploadedAt: "2026-05-22",
    uploadedBy: "Marcus Sterling (CFO) & Elena Vance (VP Procurement)",
    summary:
      "Combined strategy memos capturing the January safety stock buffer expansion to guard against port delays, followed by the May executive working capital tightening mandate to free cash flow before Q3 debt covenants.",
    rawExcerpt:
      "Jan Memo: Increase Grade-304 and aluminum billet safety stock by +20% to eliminate stockouts. May Memo: Mandate -15% aggregate inventory holding reduction across Plants A & B to release $260,000 in working capital.",
    extractedDecisionIds: ["DEC-005", "DEC-006"],
    isDemo: true,
  },
];

export const INITIAL_DEMO_DECISIONS: BusinessDecision[] = [
  {
    id: "DEC-001",
    title: "Select Precision Alloy Corp (Supplier ABC) for Grade-304 Steel",
    description:
      "Transition 80% of annual Grade-304 stainless steel bar and plate procurement from incumbent Apex Metals Depot to Precision Alloy Corp (Supplier ABC) under a 24-month fixed-tier supply agreement.",
    category: "Procurement Decisions",
    status: "Implemented",
    businessObjective:
      "Reduce raw-material unit costs by at least 7% while eliminating production delays caused by missed inbound deliveries.",
    rationale:
      "Incumbent vendor suffered 14% late-delivery variance across Q4, triggering two unscheduled line stoppages. Precision Alloy Corp offered an 8.5% unit cost reduction ($3.82/kg vs $4.18/kg), ISO 9001 lot traceability, and a contractual 7-day regional warehouse SLA.",
    decisionMaker: "Elena Vance · VP of Procurement",
    department: "Procurement & Supply Chain",
    alternativesConsidered: [
      "Renew incumbent Apex Metals Depot with penalty clauses (rejected due to chronic mill allocation delays)",
      "Split volume 50/50 with Nordic Steel Supply (rejected due to 21-day ocean freight lead times and tariff exposure)",
      "Spot-market purchasing via Continental Metals (rejected due to 11% price volatility)",
    ],
    supportingEvidence: [
      "Q1 Supplier Bid Matrix showing $184,000 projected annual savings at 2,150 metric ton volume",
      "Incoming QA inspection audit: 1.1% defect rate on Precision Alloy trial lots vs 3.2% incumbent average",
      "Signed 7-day SLA commitment with $1,500/day late-shipment rebate clause",
    ],
    financialImplications:
      "Net annual raw-material cost savings of $184,000 (-8.5% unit cost); $12,000 one-time supplier qualification audit fee.",
    financialAmountUsd: -184000,
    expectedOutcome:
      "Achieve 97%+ on-time raw-material delivery and realize $184,000 annualized COGS reduction within two quarters.",
    recordedOutcome:
      "Verified Q2–Q3 outcome: On-time delivery improved to 98.2% across 44 shipments; $91,400 realized savings recorded in first 6 months with zero steel-related line stoppages.",
    outcomeStatus: "Recorded",
    sourceDocumentId: "DOC-101",
    sourceDocumentTitle: "Q1 Raw Material Supplier Bid Comparison & Audit",
    decisionDate: "2026-02-18",
    risksIdentified: [
      "Single-source concentration risk above 75% volume",
      "Alloy surcharge pass-through exposure if nickel index rises >15%",
    ],
    suppliers: ["Precision Alloy Corp (Supplier ABC)", "Nordic Steel Supply", "Apex Metals Depot"],
    projects: ["Raw Material Cost Optimization 2026"],
    milestones: [
      {
        id: "MS-101",
        date: "2026-02-04",
        stage: "Proposed",
        title: "RFQ Issued to 4 Qualified Steel Mills",
        note: "Procurement initiated competitive tender following Q4 delivery misses.",
        actor: "Elena Vance",
      },
      {
        id: "MS-102",
        date: "2026-02-14",
        stage: "Evaluated",
        title: "Trial Lot Metallurgical & SLA Audit Completed",
        note: "QA verified 1.1% defect rate and regional warehouse stock capacity.",
        actor: "QA Engineering Team",
      },
      {
        id: "MS-103",
        date: "2026-02-18",
        stage: "Approved",
        title: "24-Month Supply Contract Executed",
        note: "80% primary allocation awarded to Precision Alloy Corp.",
        actor: "Elena Vance · Executive Sign-off",
      },
      {
        id: "MS-104",
        date: "2026-08-20",
        stage: "Outcome Recorded",
        title: "6-Month Supplier Performance Review",
        note: "98.2% on-time delivery achieved; $91,400 half-year savings verified by Finance.",
        actor: "Marcus Sterling",
      },
    ],
    isDemo: true,
  },
  {
    id: "DEC-002",
    title: "Reject Project Alpha: $1.2M Automated 5-Axis CNC Line Expansion",
    description:
      "Formally decline the capital expenditure proposal to purchase and install two automated 5-axis CNC machining cells under Project Alpha at Plant B.",
    category: "Investment Decisions",
    status: "Rejected",
    businessObjective:
      "Preserve balance-sheet liquidity and enforce a strict 30-month maximum CapEx payback threshold across manufacturing expansions.",
    rationale:
      "Under 7.8% commercial financing rates, Project Alpha's projected payback stretched to 41 months—exceeding the company's 30-month hurdle rate. In addition, Plant B's existing CNC bays operated at only 68% utilization due to scheduling fragmentation rather than hardware shortage.",
    decisionMaker: "Marcus Sterling · Chief Financial Officer",
    department: "Executive & Finance",
    alternativesConsidered: [
      "Approve full $1.2M turnkey 5-axis line (rejected due to 41-month ROI and high debt service)",
      "Phase-1 $210,000 spindle and pallet-changer retrofit on existing Haas mills (recommended for Q3 engineering review)",
      "Subcontract overflow aerospace brackets to regional Tier-2 machine shop",
    ],
    supportingEvidence: [
      "Discounted Cash Flow model showing NPV of -$64,000 at 11% corporate WACC",
      "Plant B MES machine telemetry confirming 68% average spindle utilization over 90 days",
      "Interest rate sensitivity memo highlighting $93,600 annual financing drag",
    ],
    financialImplications:
      "$1,200,000 capital expenditure avoided; preserved $285,000 annual debt-service capacity.",
    financialAmountUsd: 1200000,
    expectedOutcome:
      "Maintain debt-to-EBITDA ratio below 2.1x while addressing machining capacity via existing asset utilization and targeted $210K retrofits.",
    recordedOutcome:
      "Not applicable (proposal rejected); $1.2M capital preserved and Plant B spindle scheduling audit lifted utilization from 68% to 79% without new equipment.",
    outcomeStatus: "Not Applicable (Rejected)",
    sourceDocumentId: "DOC-102",
    sourceDocumentTitle: "Capital Allocation Committee Minutes — Project Alpha Review",
    decisionDate: "2026-03-09",
    risksIdentified: [
      "Potential lead-time constraint if defense OEM order volume exceeds +25% forecast",
      "Competitor automation advantage on complex multi-face titanium parts",
    ],
    suppliers: ["Haas Automation Integrators"],
    projects: ["Project Alpha (CNC Line Expansion)", "Plant B Retrofit Feasibility"],
    milestones: [
      {
        id: "MS-201",
        date: "2026-02-20",
        stage: "Proposed",
        title: "Project Alpha CapEx Dossier Submitted",
        note: "Engineering requested $1.2M for two automated 5-axis machining centers.",
        actor: "Engineering & CapEx",
      },
      {
        id: "MS-202",
        date: "2026-03-04",
        stage: "Evaluated",
        title: "MES Utilization & WACC Stress Test",
        note: "Finance flagged 68% baseline utilization and 41-month payback.",
        actor: "Marcus Sterling",
      },
      {
        id: "MS-203",
        date: "2026-03-09",
        stage: "Rejected",
        title: "Capital Committee Voted 4-1 to Reject",
        note: "Directed Operations to improve existing bay utilization and scope a $210K retrofit.",
        actor: "Capital Allocation Committee",
      },
    ],
    isDemo: true,
  },
  {
    id: "DEC-003",
    title: "Transition Line 3 to Cellular Pull-Flow Production Workflow",
    description:
      "Redesign Plant B Assembly Line 3 from long-run batch-and-queue processing into four U-shaped cellular pull-flow workstations with Kanban replenishment.",
    category: "Operational Decisions",
    status: "Implemented",
    businessObjective:
      "Eliminate recurring weekend overtime costs and compress end-to-end order cycle time by at least 15%.",
    rationale:
      "Line 3 accumulated 22% idle work-in-process wait time between stamping, deburring, and final assembly bays, causing $46,000 per quarter in overtime to meet Friday shipping windows.",
    decisionMaker: "David Chen · Director of Plant Operations",
    department: "Plant Operations",
    alternativesConsidered: [
      "Add a partial third night shift (rejected due to $195,000 annual labor cost and supervisor shortage)",
      "Outsource sub-assembly kitting to external vendor (rejected due to 4.1% transit damage risk)",
    ],
    supportingEvidence: [
      "6-week time-motion study measuring 142 minutes of non-value-added material transit per batch",
      "Quarterly payroll ledger confirming $46,000/quarter overtime spend on Line 3",
      "Pilot simulation demonstrating 18% throughput gain using existing 14-operator headcount",
    ],
    financialImplications:
      "$38,500 one-time modular workstation & Kanban rack investment; projected $148,000 annual overtime and scrap savings.",
    financialAmountUsd: -109500,
    expectedOutcome:
      "Reduce Line 3 unit cycle time by 15-20% and cut quarterly overtime spend by >65% within 90 days.",
    recordedOutcome:
      "Verified Q3 operational review: Cycle time fell 18.4%, scrap rate dropped from 3.4% to 1.9%, and Q3 overtime fell to $13,200 (saving $32,800 in first full quarter).",
    outcomeStatus: "Recorded",
    sourceDocumentId: "DOC-103",
    sourceDocumentTitle: "Plant B Line 3 Workflow & Bottleneck Operational Audit",
    decisionDate: "2026-04-22",
    risksIdentified: [
      "3-day scheduled changeover downtime during floor reconfiguration",
      "Operator cross-training learning curve during first 3 weeks",
    ],
    suppliers: ["LeanFlow Industrial Racking"],
    projects: ["Line 3 Cellular Pull-Flow Redesign"],
    milestones: [
      {
        id: "MS-301",
        date: "2026-04-05",
        stage: "Proposed",
        title: "Time-Motion Bottleneck Audit Initiated",
        note: "Operations measured WIP queue delays across Line 3.",
        actor: "David Chen",
      },
      {
        id: "MS-302",
        date: "2026-04-22",
        stage: "Approved",
        title: "Cellular Layout & $38.5K Tooling Approved",
        note: "Plant leadership signed off on weekend floor conversion.",
        actor: "David Chen · COO Review",
      },
      {
        id: "MS-303",
        date: "2026-05-11",
        stage: "Process Change",
        title: "Four U-Shaped Pull Cells Commissioned",
        note: "Operators completed cross-training and Kanban cards went live.",
        actor: "Line 3 Supervisors",
      },
      {
        id: "MS-304",
        date: "2026-08-15",
        stage: "Outcome Recorded",
        title: "90-Day Throughput & Scrap Audit Verified",
        note: "18.4% faster cycle time and 1.9% scrap rate confirmed.",
        actor: "David Chen",
      },
    ],
    isDemo: true,
  },
  {
    id: "DEC-004",
    title: "Approve Q3 Industrial OEM Direct Outreach & Trade Expo Campaign",
    description:
      "Authorize $95,000 commercial marketing budget for account-based OEM engineering outreach, technical tolerance whitepapers, and primary exhibitor sponsorship at the Midwest Precision Manufacturing Expo.",
    category: "Marketing Decisions",
    status: "Approved",
    businessObjective:
      "Generate 45 qualified mid-market OEM RFQs and $1.8M in new pipeline value for custom precision assemblies in H2.",
    rationale:
      "Prior-year broad digital search ads yielded only 1.2% industrial RFQ conversion at high cost-per-lead. Direct engineering outreach combined with live hardware demonstrations at regional OEM expos historically delivered 4.6x higher contract close rates.",
    decisionMaker: "Priya Nair · Head of Industrial Marketing",
    department: "Marketing & Growth",
    alternativesConsidered: [
      "Repeat $90,000 programmatic search & social ad campaign (rejected due to 1.2% prior-year conversion)",
      "Defer marketing spend until Q4 (rejected because OEM supplier qualification cycles take 90-120 days)",
    ],
    supportingEvidence: [
      "CRM attribution report showing 62% of 2025 new OEM accounts originated from technical trade shows and direct engineering demos",
      "Target account list of 180 Midwest hydraulic, robotics, and medical device OEMs",
    ],
    financialImplications:
      "$95,000 approved Q3 marketing expenditure ($52K Expo booth & sample kits, $43K ABM outreach & engineering collateral).",
    financialAmountUsd: 95000,
    expectedOutcome:
      "Deliver 45 qualified OEM RFQs and at least $1.8M in quoted pipeline within 120 days of campaign launch.",
    recordedOutcome:
      "Pending final 120-day review: Early expo pre-bookings secured 19 engineering consultations; full RFQ pipeline reconciliation scheduled for late Q4.",
    outcomeStatus: "Pending Review",
    sourceDocumentId: "DOC-104",
    sourceDocumentTitle: "Q3 OEM Mid-Market Outreach & Trade Expo Proposal",
    decisionDate: "2026-06-14",
    risksIdentified: [
      "Long OEM vendor onboarding cycles delaying revenue recognition into next fiscal year",
      "Sales engineering bandwidth bottleneck if >40 RFQs arrive simultaneously",
    ],
    suppliers: ["Midwest Expo Organizers", "Forge B2B Industrial Creative"],
    projects: ["Q3 OEM Growth & Trade Expo Campaign"],
    milestones: [
      {
        id: "MS-401",
        date: "2026-06-02",
        stage: "Proposed",
        title: "Q3 OEM Campaign Brief Submitted",
        note: "Marketing presented CRM attribution data against prior digital ad spend.",
        actor: "Priya Nair",
      },
      {
        id: "MS-402",
        date: "2026-06-14",
        stage: "Approved",
        title: "$95,000 Campaign Budget Authorized",
        note: "Executive team approved ABM + Midwest Expo allocation.",
        actor: "CEO & CFO Sign-off",
      },
    ],
    isDemo: true,
  },
  {
    id: "DEC-005",
    title: "Q1 Raw Material Safety Stock Buffer Expansion (+20% Reserve)",
    description:
      "Increase minimum safety stock thresholds across critical Grade-304 steel and 6061 aluminum billets by 20% across Plant A and Plant B warehouses.",
    category: "Strategic Decisions",
    status: "Implemented",
    businessObjective:
      "Achieve 99%+ production line continuity despite Q1 regional freight disruptions and mill allocation backlogs.",
    rationale:
      "Two winter freight bottlenecks in December caused 18 hours of unscheduled downtime costing $4,200/hour in idle labor. Holding an additional 14 days of buffer stock insulated production schedules from inbound variability.",
    decisionMaker: "Elena Vance · VP of Procurement",
    department: "Procurement & Supply Chain",
    alternativesConsidered: [
      "Maintain lean Just-in-Time 5-day buffer (rejected due to high line-stoppage penalty)",
      "Air-freight emergency replenishments (rejected due to prohibitive freight surcharges)",
    ],
    supportingEvidence: [
      "Downtime cost ledger ($4,200/hr idle line cost during December freight delay)",
      "Q1 regional carrier reliability forecast warning of 6-9 day transit variance",
    ],
    financialImplications:
      "$310,000 incremental working capital tied up in raw-material inventory; prevented ~$150,000 estimated downtime losses.",
    financialAmountUsd: 310000,
    expectedOutcome:
      "Maintain >99% schedule adherence through Q1 and eliminate raw-material stockout downtime.",
    recordedOutcome:
      "Achieved expected operational outcome: Plant uptime reached 99.4% through Q1 with zero stockouts, though warehouse carrying costs and tied-up cash rose by $310,000—prompting May working capital review.",
    outcomeStatus: "Recorded",
    sourceDocumentId: "DOC-105",
    sourceDocumentTitle: "H1 Supply Continuity & Working Capital Strategy Memos",
    decisionDate: "2026-01-12",
    risksIdentified: [
      "Elevated working capital lockup and warehouse floor congestion",
      "Conflicts with strict Q2 cash-conversion targets",
    ],
    suppliers: ["Precision Alloy Corp (Supplier ABC)", "Apex Metals Depot"],
    projects: ["Q1 Supply Chain Resilience Initiative"],
    milestones: [
      {
        id: "MS-501",
        date: "2026-01-12",
        stage: "Approved",
        title: "+20% Safety Stock Policy Activated",
        note: "ERP reorder points raised across Plant A and B.",
        actor: "Elena Vance",
      },
      {
        id: "MS-502",
        date: "2026-04-02",
        stage: "Outcome Recorded",
        title: "Q1 Uptime Target Exceeded (99.4%)",
        note: "Zero stockout stoppages recorded; Finance flagged $310K cash lockup.",
        actor: "David Chen",
      },
    ],
    isDemo: true,
  },
  {
    id: "DEC-006",
    title: "Q2 Working Capital Tightening & Inventory Cap Mandate (-15%)",
    description:
      "Enforce a 15% reduction in aggregate raw-material and WIP inventory holding levels across Plants A and B ahead of Q3 credit facility covenant testing.",
    category: "Financial Decisions",
    status: "Under Review",
    businessObjective:
      "Release $260,000 in free cash flow before Q3 bank covenant measurement and reduce warehouse carrying overhead.",
    rationale:
      "Following the Q1 safety stock buildup (DEC-005), cash conversion days expanded from 44 to 61 days. Finance mandated a 15% inventory drawdown now that Precision Alloy Corp's 7-day regional SLA (DEC-001) reduced inbound lead-time risk.",
    decisionMaker: "Marcus Sterling · Chief Financial Officer",
    department: "Executive & Finance",
    alternativesConsidered: [
      "Draw down revolving credit line at 8.1% APR (rejected to avoid covenant leverage spike)",
      "Exempt Plant B stainless steel from cuts (under review with Procurement)",
    ],
    supportingEvidence: [
      "April Balance Sheet showing Cash Conversion Cycle rose to 61 days (+17 days vs target)",
      "Precision Alloy Corp 7-day SLA performance reducing need for 20% buffer on steel SKUs",
    ],
    financialImplications:
      "Projected $260,000 cash release over 75 days; potential conflict with Q1 +20% safety stock mandate on aluminum billets.",
    financialAmountUsd: -260000,
    expectedOutcome:
      "Return Cash Conversion Cycle below 48 days while keeping stockout incidents under 1%.",
    recordedOutcome:
      "Under active reconciliation: Procurement flagged tension with DEC-005 on 6061 aluminum billets where regional lead times remain 16 days.",
    outcomeStatus: "Pending Review",
    sourceDocumentId: "DOC-105",
    sourceDocumentTitle: "H1 Supply Continuity & Working Capital Strategy Memos",
    decisionDate: "2026-05-24",
    risksIdentified: [
      "Direct policy conflict with DEC-005 (+20% safety stock mandate) on non-SLA aluminum SKUs",
      "Risk of expediting fees if Q3 OEM orders surge above forecast",
    ],
    suppliers: ["Precision Alloy Corp (Supplier ABC)"],
    projects: ["Q2 Working Capital Optimization"],
    milestones: [
      {
        id: "MS-601",
        date: "2026-05-24",
        stage: "Proposed",
        title: "CFO Issued -15% Inventory Holding Mandate",
        note: "Finance requested drawdown across all SKUs to free $260K cash.",
        actor: "Marcus Sterling",
      },
      {
        id: "MS-602",
        date: "2026-06-05",
        stage: "Evaluated",
        title: "Procurement Flagged Policy Tension with DEC-005",
        note: "Recommended applying -15% cut only to SLA-backed steel SKUs while keeping aluminum buffer.",
        actor: "Elena Vance",
      },
    ],
    isDemo: true,
  },
];
