import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  FolderUp,
  MessageSquareText,
  Network,
  History,
  Menu,
  X,
  RotateCcw,
  Info,
  Plus,
  LogOut,
  Loader2,
  AlertCircle,
  Check,
  Pencil,
} from "lucide-react";
import { onAuthStateChanged, User } from "firebase/auth";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { auth, signOutUser } from "./firebase";
import {
  clearUserSavedRecords,
  deleteUserDocumentAndDecisions,
  ensureUserProfile,
  saveDecisionOutcome,
  saveUserDocumentAndDecisions,
  subscribeUserWorkspace,
  updateWorkspaceCompanyName,
  UserWorkspaceProfile,
} from "./services/userWorkspaceService";
import {
  ActiveTab,
  BusinessDecision,
  BusinessDocument,
  DecisionStatus,
} from "./types/decision";
import {
  DEMO_COMPANY_NAME,
  INITIAL_DEMO_DECISIONS,
  INITIAL_DEMO_DOCUMENTS,
} from "./data/demoData";
import { DashboardView } from "./components/DashboardView";
import { DecisionRegistryView } from "./components/DecisionRegistryView";
import { DocumentsView } from "./components/DocumentsView";
import { AssistantView } from "./components/AssistantView";
import { KnowledgeGraphView } from "./components/KnowledgeGraphView";
import { TimelineView } from "./components/TimelineView";
import { DecisionDetailDrawer } from "./components/DecisionDetailDrawer";
import { LoginView } from "./components/LoginView";

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "Overview Dashboard", icon: LayoutDashboard },
  { id: "decisions", label: "Decision Registry", icon: ClipboardList },
  { id: "documents", label: "Document Management", icon: FolderUp },
  { id: "assistant", label: "AI Assistant", icon: MessageSquareText },
  { id: "graph", label: "Knowledge Graph", icon: Network },
  { id: "timeline", label: "Business Timeline", icon: History },
];

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Executive Decision Overview",
    subtitle: "Every Business Decision Has a Story. Never Lose It.",
  },
  decisions: {
    title: "Business Decision Registry",
    subtitle:
      "Structured archive of rationale, alternatives, evidence, and outcomes across 9 corporate categories.",
  },
  documents: {
    title: "Document Management & AI Extraction",
    subtitle:
      "Upload PDF, DOCX, TXT, or XLSX business records to extract decisions with Gemini AI.",
  },
  assistant: {
    title: "AI Decision Intelligence Assistant",
    subtitle:
      "Query recorded rationale, supplier selections, CapEx rejections, and potential conflicts.",
  },
  graph: {
    title: "Enterprise Knowledge Graph",
    subtitle:
      "Trace relationships across decisions, decision makers, departments, suppliers, risks, and outcomes.",
  },
  timeline: {
    title: "Business Decision Timeline",
    subtitle:
      "Chronological progression of proposals, approvals, operational shifts, and verified outcomes.",
  },
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserWorkspaceProfile | null>(null);
  const [userDocuments, setUserDocuments] = useState<BusinessDocument[]>([]);
  const [userDecisions, setUserDecisions] = useState<BusinessDecision[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(
    null
  );

  const [editingCompany, setEditingCompany] = useState(false);
  const [companyDraft, setCompanyDraft] = useState("");
  const [isSavingCompany, setIsSavingCompany] = useState(false);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setUserDocuments([]);
        setUserDecisions([]);
        setSelectedDecisionId(null);
        setSyncError(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load user profile and subscribe to per-user Firestore workspace once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    const uid = user.uid;

    ensureUserProfile(user)
      .then((loadedProfile) => {
        if (active) {
          setProfile(loadedProfile);
          setCompanyDraft(loadedProfile.companyName);
        }
      })
      .catch((err) => {
        if (active) {
          setSyncError(
            err instanceof Error
              ? err.message
              : "Failed to initialize user workspace profile."
          );
        }
      });

    const unsubWorkspace = subscribeUserWorkspace(uid, {
      onDocuments: (docs) => {
        if (active) setUserDocuments(docs);
      },
      onDecisions: (decs) => {
        if (active) setUserDecisions(decs);
      },
    });

    return () => {
      active = false;
      unsubWorkspace();
    };
  }, [authReady, user?.uid]);

  // Merge user's saved cloud records with built-in Apex Manufacturing Solutions demonstration records
  const documents = useMemo<BusinessDocument[]>(() => {
    const sortedUserDocs = [...userDocuments].sort((a, b) =>
      b.uploadedAt.localeCompare(a.uploadedAt)
    );
    return [...sortedUserDocs, ...INITIAL_DEMO_DOCUMENTS];
  }, [userDocuments]);

  const decisions = useMemo<BusinessDecision[]>(() => {
    const overrideMap = new Map<string, BusinessDecision>();
    const customList: BusinessDecision[] = [];

    for (const dec of userDecisions) {
      if (dec.isDemo) {
        overrideMap.set(dec.id, dec);
      } else {
        customList.push(dec);
      }
    }

    const mergedDemo = INITIAL_DEMO_DECISIONS.map(
      (demoDec) => overrideMap.get(demoDec.id) || demoDec
    );

    customList.sort((a, b) => b.decisionDate.localeCompare(a.decisionDate));
    return [...customList, ...mergedDemo];
  }, [userDecisions]);

  const selectedDecision = useMemo(
    () =>
      selectedDecisionId
        ? decisions.find((d) => d.id === selectedDecisionId) || null
        : null,
    [decisions, selectedDecisionId]
  );

  const handleAddDocumentAndDecisions = async (
    newDoc: BusinessDocument,
    newDecisions: BusinessDecision[]
  ) => {
    if (!user) return;
    setSyncError(null);
    await saveUserDocumentAndDecisions(user.uid, newDoc, newDecisions);
  };

  const handleRemoveDocument = async (docId: string) => {
    if (!user) return;
    setSyncError(null);
    const linkedIds = userDecisions
      .filter((d) => d.sourceDocumentId === docId && !d.isDemo)
      .map((d) => d.id);
    if (
      selectedDecision &&
      selectedDecision.sourceDocumentId === docId &&
      !selectedDecision.isDemo
    ) {
      setSelectedDecisionId(null);
    }
    try {
      await deleteUserDocumentAndDecisions(user.uid, docId, linkedIds);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : "Unable to delete document from your account."
      );
    }
  };

  const handleUpdateOutcome = async (
    decisionId: string,
    recordedOutcome: string,
    outcomeStatus: BusinessDecision["outcomeStatus"],
    newStatus: DecisionStatus
  ) => {
    if (!user) return;
    setSyncError(null);
    const target = decisions.find((d) => d.id === decisionId);
    if (!target) return;

    const todayIso = new Date().toISOString().slice(0, 10);
    const actorName =
      profile?.displayName || user.displayName || user.email || "Workspace User";

    const updated: BusinessDecision = {
      ...target,
      recordedOutcome,
      outcomeStatus,
      status: newStatus,
      milestones: [
        ...target.milestones,
        {
          id: `MS-${Date.now()}`,
          date: todayIso,
          stage: "Outcome Recorded",
          title: `Status Updated to ${newStatus}`,
          note:
            recordedOutcome ||
            `Review status updated to ${newStatus} by ${actorName}.`,
          actor: actorName,
        },
      ],
    };

    try {
      await saveDecisionOutcome(user.uid, updated);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : "Unable to save decision outcome update."
      );
    }
  };

  const handleSelectDecisionById = (id: string) => {
    const found = decisions.find(
      (d) => d.id.toLowerCase() === id.trim().toLowerCase()
    );
    if (found) {
      setSelectedDecisionId(found.id);
    }
  };

  const handleResetDemoData = async () => {
    if (!user) return;
    setSyncError(null);
    try {
      await clearUserSavedRecords(
        user.uid,
        userDocuments.map((d) => d.id),
        userDecisions.map((d) => d.id)
      );
      setSelectedDecisionId(null);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : "Unable to clear saved records right now."
      );
    }
  };

  const handleSaveCompanyName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !companyDraft.trim()) return;
    setIsSavingCompany(true);
    setSyncError(null);
    try {
      const saved = await updateWorkspaceCompanyName(user.uid, companyDraft);
      setProfile((prev) => (prev ? { ...prev, companyName: saved } : prev));
      setEditingCompany(false);
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : "Failed to update workspace name."
      );
    } finally {
      setIsSavingCompany(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#090C12] text-slate-100 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
          <span>Initializing DecisionTrace Workspace...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <MotionConfig reducedMotion="user">
        <LoginView />
      </MotionConfig>
    );
  }

  const hasCustomData = userDocuments.length > 0 || userDecisions.length > 0;
  const workspaceLabel = profile?.companyName || "My Enterprise Workspace";
  const currentUserName =
    profile?.displayName || user.displayName || user.email || "Workspace User";
  const currentHeader = TAB_TITLES[activeTab];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex bg-[#090C12] text-slate-100 relative overflow-x-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-cyan-400 focus:text-slate-950 focus:font-semibold focus:text-xs"
        >
          Skip to main content
        </a>

        {/* Google Flow Ambient Studio Aurora Background */}
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none overflow-hidden z-0"
        >
          <div className="flow-aurora absolute -top-40 left-1/4 w-[620px] h-[620px] rounded-full bg-indigo-600/14 blur-[130px]" />
          <div className="flow-aurora absolute top-16 -right-24 w-[520px] h-[520px] rounded-full bg-cyan-500/12 blur-[120px]" />
          <div className="flow-aurora absolute -bottom-48 left-1/3 w-[560px] h-[440px] rounded-full bg-amber-500/8 blur-[130px]" />
        </div>

        {/* Mobile Overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Frosted Obsidian Studio Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0D111A]/90 backdrop-blur-xl text-slate-100 border-r border-white/10 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div>
            {/* Brand Block */}
            <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-2 bg-[radial-gradient(ellipse_at_top_left,_rgba(56,189,248,0.14),_transparent_70%)]">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-6 rounded-xs bg-gradient-to-b from-cyan-300 via-sky-400 to-indigo-500 shrink-0 shadow-[0_0_12px_rgba(34,211,238,0.45)]" />
                  <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
                    DecisionTrace AI
                  </span>
                </div>
                <div className="mt-1 pl-5 text-xs text-cyan-300/90 font-medium">
                  Lite · Business Studio
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1.5 text-slate-400 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active User Workspace */}
            <div className="px-5 py-3.5 border-b border-white/[0.07]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Personal Workspace
                </span>
                {!editingCompany && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompanyDraft(workspaceLabel);
                      setEditingCompany(true);
                    }}
                    className="p-1 text-slate-400 hover:text-cyan-300 rounded transition-colors"
                    aria-label="Edit workspace name"
                    title="Edit workspace name"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                )}
              </div>
              {editingCompany ? (
                <form
                  onSubmit={handleSaveCompanyName}
                  className="mt-1.5 flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={companyDraft}
                    onChange={(e) => setCompanyDraft(e.target.value)}
                    aria-label="Workspace organization name"
                    maxLength={140}
                    className="w-full rounded bg-black/40 border border-cyan-400/50 px-2 py-1 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isSavingCompany}
                    aria-label="Save workspace name"
                    className="p-1 text-emerald-300 hover:text-emerald-200 shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="mt-0.5 text-xs font-semibold text-slate-100 truncate">
                  {workspaceLabel}
                </div>
              )}
            </div>

            {/* Navigation with Fluid layoutId Glide */}
            <nav className="px-3 py-4 space-y-1" aria-label="Main Navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const badgeCount =
                  item.id === "decisions"
                    ? decisions.length
                    : item.id === "documents"
                    ? documents.length
                    : null;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? "text-white"
                        : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="flowActiveNavPill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-500/25 via-sky-500/20 to-cyan-500/15 border border-cyan-400/30 shadow-[0_0_20px_-6px_rgba(34,211,238,0.35)]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive ? "text-cyan-300" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badgeCount !== null && (
                      <span
                        className={`relative z-10 font-mono tabular-nums text-[11px] ${
                          isActive ? "text-cyan-300" : "text-slate-500"
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Account & Footer */}
          <div className="px-4 py-4 border-t border-white/10 space-y-3">
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={currentUserName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover shrink-0 border border-white/15"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-xs font-semibold text-cyan-200 shrink-0">
                  {currentUserName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">
                  {currentUserName}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {user.email}
                </div>
              </div>
            </div>

            {hasCustomData && (
              <button
                type="button"
                onClick={handleResetDemoData}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 rounded-md transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear My Saved Records</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-white/[0.03] hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/30 rounded-md transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Studio Viewport */}
        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          {/* Frosted Top Studio Header */}
          <header className="sticky top-0 z-30 bg-[#0D111A]/75 backdrop-blur-xl border-b border-white/10 px-5 sm:px-8 py-3.5 flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-white"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="text-xs text-slate-400 truncate">
                  {workspaceLabel} / {currentHeader.title}
                </div>
                <h1 className="text-lg font-semibold text-white truncate">
                  {currentHeader.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("documents")}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 hover:from-cyan-200 hover:to-indigo-200 rounded-md transition-all shadow-[0_0_24px_-6px_rgba(56,189,248,0.55)] whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Analyze Document</span>
              </button>
            </div>
          </header>

          {/* Demonstration Notice Banner */}
          <div className="bg-gradient-to-r from-indigo-950/55 via-slate-900/60 to-cyan-950/45 border-b border-white/[0.08] px-5 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>
                <strong className="font-semibold text-white">
                  Demonstration Records:
                </strong>{" "}
                Preloaded scenarios represent simulated sample records for{" "}
                <span className="font-medium text-cyan-200">
                  {DEMO_COMPANY_NAME}
                </span>
                , while your uploaded documents and decisions are saved privately
                to your account.
              </span>
            </div>
          </div>

          {syncError && (
            <div
              role="alert"
              className="mx-5 sm:mx-8 mt-4 flex items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{syncError}</span>
              </div>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="text-rose-200 hover:text-white underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Viewport Content with Google Flow Blur-Scale Transition */}
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 px-5 sm:px-8 py-6 max-w-[1440px] w-full mx-auto focus:outline-none"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12, scale: 0.992, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, scale: 0.995, filter: "blur(3px)" }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeTab === "dashboard" && (
                  <DashboardView
                    decisions={decisions}
                    documents={documents}
                    onSelectDecision={(d) => setSelectedDecisionId(d.id)}
                    onNavigate={setActiveTab}
                  />
                )}

                {activeTab === "decisions" && (
                  <DecisionRegistryView
                    decisions={decisions}
                    onSelectDecision={(d) => setSelectedDecisionId(d.id)}
                    onOpenDocuments={() => setActiveTab("documents")}
                  />
                )}

                {activeTab === "documents" && (
                  <DocumentsView
                    documents={documents}
                    decisions={decisions}
                    currentUserName={currentUserName}
                    onAddDocumentAndDecisions={handleAddDocumentAndDecisions}
                    onRemoveDocument={handleRemoveDocument}
                    onSelectDecision={(d) => setSelectedDecisionId(d.id)}
                  />
                )}

                {activeTab === "assistant" && (
                  <AssistantView
                    decisions={decisions}
                    documents={documents}
                    onSelectDecisionById={handleSelectDecisionById}
                  />
                )}

                {activeTab === "graph" && (
                  <KnowledgeGraphView
                    decisions={decisions}
                    documents={documents}
                    onSelectDecisionById={handleSelectDecisionById}
                  />
                )}

                {activeTab === "timeline" && (
                  <TimelineView
                    decisions={decisions}
                    onSelectDecision={(d) => setSelectedDecisionId(d.id)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Decision Dossier Slide-Over */}
        <DecisionDetailDrawer
          decision={selectedDecision}
          onClose={() => setSelectedDecisionId(null)}
          onUpdateOutcome={handleUpdateOutcome}
        />
      </div>
    </MotionConfig>
  );
}
