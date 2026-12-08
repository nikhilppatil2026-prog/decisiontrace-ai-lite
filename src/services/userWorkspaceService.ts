import { User } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { BusinessDecision, BusinessDocument } from "../types/decision";

export interface UserWorkspaceProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  companyName: string;
}

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function toSafeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
  if (cleaned && SAFE_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(value: string | undefined | null, maxLen: number, fallback = ""): string {
  const str = typeof value === "string" ? value : fallback;
  return str.slice(0, maxLen);
}

function clampStrList(list: string[] | undefined | null, maxItems: number): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.slice(0, 500));
}

function sanitizeMilestones(milestones: BusinessDecision["milestones"]) {
  if (!Array.isArray(milestones)) return [];
  return milestones.slice(0, 30).map((m, idx) => ({
    id: toSafeId(m.id || `MS-${idx + 1}`, "MS"),
    date: clampStr(m.date, 32, new Date().toISOString().slice(0, 10)),
    stage: m.stage || "Approved",
    title: clampStr(m.title, 200, "Decision Milestone"),
    note: clampStr(m.note, 1000, ""),
    actor: clampStr(m.actor, 160, "Workspace User"),
  }));
}

function sanitizeIsoDate(raw: string | undefined): string {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  return new Date().toISOString().slice(0, 10);
}

export async function ensureUserProfile(user: User): Promise<UserWorkspaceProfile> {
  const path = `users/${user.uid}/private/info`;
  const ref = doc(db, "users", user.uid, "private", "info");
  const displayName = clampStr(
    user.displayName || user.email?.split("@")[0] || "Executive User",
    120,
    "Executive User"
  );
  const email = clampStr(user.email, 320, "user@example.com");
  const photoURL = user.photoURL ? clampStr(user.photoURL, 1000) : undefined;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        email,
        displayName,
        companyName: "My Enterprise Workspace",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        payload.photoURL = photoURL;
      }
      await setDoc(ref, payload);
      return {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        companyName: "My Enterprise Workspace",
      };
    }

    const existing = snap.data();
    const needsSync =
      existing.displayName !== displayName ||
      (photoURL && existing.photoURL !== photoURL);
    if (needsSync) {
      const updates: Record<string, unknown> = {
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        updates.photoURL = photoURL;
      }
      await updateDoc(ref, updates);
    }

    return {
      uid: user.uid,
      email: typeof existing.email === "string" ? existing.email : email,
      displayName:
        typeof existing.displayName === "string" ? existing.displayName : displayName,
      photoURL:
        typeof existing.photoURL === "string" ? existing.photoURL : photoURL,
      companyName:
        typeof existing.companyName === "string"
          ? existing.companyName
          : "My Enterprise Workspace",
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateWorkspaceCompanyName(
  uid: string,
  companyName: string
): Promise<string> {
  const trimmed = clampStr(companyName.trim(), 140, "My Enterprise Workspace");
  const finalName = trimmed || "My Enterprise Workspace";
  const path = `users/${uid}/private/info`;
  try {
    await updateDoc(doc(db, "users", uid, "private", "info"), {
      companyName: finalName,
      updatedAt: serverTimestamp(),
    });
    return finalName;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function buildDocumentPayload(
  uid: string,
  docItem: BusinessDocument
): Record<string, unknown> {
  const safeDocId = toSafeId(docItem.id, "DOC");
  const payload: Record<string, unknown> = {
    id: safeDocId,
    ownerId: uid,
    title: clampStr(docItem.title, 300, "Untitled Business Document"),
    fileName: clampStr(docItem.fileName, 260, "document.txt"),
    documentType: docItem.documentType,
    fileFormat: docItem.fileFormat,
    processingStatus: docItem.processingStatus,
    uploadedAt: sanitizeIsoDate(docItem.uploadedAt),
    uploadedBy: clampStr(docItem.uploadedBy, 160, "Workspace User"),
    summary: clampStr(docItem.summary, 2500, ""),
    rawExcerpt: clampStr(docItem.rawExcerpt, 1500, ""),
    extractedDecisionIds: clampStrList(docItem.extractedDecisionIds, 30),
    isDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof docItem.fullText === "string" && docItem.fullText.length > 0) {
    payload.fullText = clampStr(docItem.fullText, 12000);
  }
  return payload;
}

function buildDecisionPayload(
  uid: string,
  decision: BusinessDecision,
  overrideSourceDocId?: string
): Record<string, unknown> {
  const safeId = toSafeId(decision.id, "DEC");
  const clampedAmount = Number.isFinite(decision.financialAmountUsd)
    ? Math.max(-10_000_000_000, Math.min(10_000_000_000, decision.financialAmountUsd))
    : 0;

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    title: clampStr(decision.title, 300, "Business Decision"),
    description: clampStr(decision.description, 4000, "Not documented in source"),
    category: decision.category,
    status: decision.status,
    businessObjective: clampStr(
      decision.businessObjective,
      2000,
      "Not documented in source"
    ),
    rationale: clampStr(decision.rationale, 4000, "Not documented in source"),
    decisionMaker: clampStr(decision.decisionMaker, 200, "Not documented in source"),
    department: clampStr(decision.department, 160, "Executive & Operations"),
    alternativesConsidered: clampStrList(decision.alternativesConsidered, 20),
    supportingEvidence: clampStrList(decision.supportingEvidence, 20),
    financialImplications: clampStr(
      decision.financialImplications,
      1500,
      "Not documented in source"
    ),
    financialAmountUsd: clampedAmount,
    expectedOutcome: clampStr(
      decision.expectedOutcome,
      2500,
      "Not documented in source"
    ),
    outcomeStatus: decision.outcomeStatus,
    sourceDocumentId: toSafeId(
      overrideSourceDocId || decision.sourceDocumentId,
      "DOC"
    ),
    sourceDocumentTitle: clampStr(
      decision.sourceDocumentTitle,
      300,
      "Uploaded Business Document"
    ),
    decisionDate: sanitizeIsoDate(decision.decisionDate),
    risksIdentified: clampStrList(decision.risksIdentified, 20),
    suppliers: clampStrList(decision.suppliers, 20),
    projects: clampStrList(decision.projects, 20),
    milestones: sanitizeMilestones(decision.milestones),
    isDemo: Boolean(decision.isDemo),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof decision.recordedOutcome === "string") {
    payload.recordedOutcome = clampStr(decision.recordedOutcome, 3000);
  }
  if (Array.isArray(decision.missingInformation)) {
    payload.missingInformation = clampStrList(decision.missingInformation, 20);
  }
  if (
    decision.dateSource === "Documented in source" ||
    decision.dateSource === "Recorded at upload"
  ) {
    payload.dateSource = decision.dateSource;
  }

  return payload;
}

export async function saveUserDocumentAndDecisions(
  uid: string,
  newDoc: BusinessDocument,
  newDecisions: BusinessDecision[]
): Promise<void> {
  const safeDocId = toSafeId(newDoc.id, "DOC");
  const path = `users/${uid}/documents/${safeDocId}`;
  try {
    const batch = writeBatch(db);
    const docRef = doc(db, "users", uid, "documents", safeDocId);
    batch.set(docRef, buildDocumentPayload(uid, { ...newDoc, id: safeDocId }));

    for (const dec of newDecisions) {
      const safeDecId = toSafeId(dec.id, "DEC");
      const decRef = doc(db, "users", uid, "decisions", safeDecId);
      batch.set(
        decRef,
        buildDecisionPayload(
          uid,
          { ...dec, id: safeDecId, isDemo: false },
          safeDocId
        )
      );
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDecisionOutcome(
  uid: string,
  updatedDecision: BusinessDecision
): Promise<void> {
  const safeId = toSafeId(updatedDecision.id, "DEC");
  const path = `users/${uid}/decisions/${safeId}`;
  const ref = doc(db, "users", uid, "decisions", safeId);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        recordedOutcome: clampStr(updatedDecision.recordedOutcome || "", 3000),
        outcomeStatus: updatedDecision.outcomeStatus,
        status: updatedDecision.status,
        milestones: sanitizeMilestones(updatedDecision.milestones),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, buildDecisionPayload(uid, { ...updatedDecision, id: safeId }));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserDocumentAndDecisions(
  uid: string,
  docId: string,
  linkedDecisionIds: string[]
): Promise<void> {
  const safeDocId = toSafeId(docId, "DOC");
  const path = `users/${uid}/documents/${safeDocId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, "users", uid, "documents", safeDocId));
    for (const decId of linkedDecisionIds) {
      const safeDecId = toSafeId(decId, "DEC");
      batch.delete(doc(db, "users", uid, "decisions", safeDecId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearUserSavedRecords(
  uid: string,
  docIds: string[],
  decisionIds: string[]
): Promise<void> {
  const path = `users/${uid}/documents`;
  try {
    const batch = writeBatch(db);
    for (const docId of docIds) {
      batch.delete(doc(db, "users", uid, "documents", toSafeId(docId, "DOC")));
    }
    for (const decId of decisionIds) {
      batch.delete(doc(db, "users", uid, "decisions", toSafeId(decId, "DEC")));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserWorkspace(
  uid: string,
  callbacks: {
    onDocuments: (docs: BusinessDocument[]) => void;
    onDecisions: (decisions: BusinessDecision[]) => void;
  }
): () => void {
  const docsPath = `users/${uid}/documents`;
  const decisionsPath = `users/${uid}/decisions`;

  const docsQuery = query(
    collection(db, "users", uid, "documents"),
    where("ownerId", "==", uid),
    limit(100)
  );

  const decisionsQuery = query(
    collection(db, "users", uid, "decisions"),
    where("ownerId", "==", uid),
    limit(150)
  );

  const unsubDocs = onSnapshot(
    docsQuery,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data() as BusinessDocument;
        return {
          ...data,
          id: d.id,
          isDemo: false,
        };
      });
      callbacks.onDocuments(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, docsPath);
    }
  );

  const unsubDecisions = onSnapshot(
    decisionsQuery,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data() as BusinessDecision;
        return {
          ...data,
          id: d.id,
        };
      });
      callbacks.onDecisions(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, decisionsPath);
    }
  );

  return () => {
    unsubDocs();
    unsubDecisions();
  };
}
