import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  History,
  Loader2,
  Lock,
  Network,
  ShieldCheck,
} from "lucide-react";
import { motion } from "motion/react";
import { signInWithGooglePopup } from "../firebase";

const HIGHLIGHTS = [
  {
    icon: FileSearch,
    title: "AI Decision Extraction",
    desc: "Upload PDF, DOCX, XLSX, or TXT corporate records and preserve rationale, evidence, and alternatives.",
  },
  {
    icon: Network,
    title: "Interactive Knowledge Graph",
    desc: "Trace connections across decision makers, departments, suppliers, risks, and outcomes.",
  },
  {
    icon: History,
    title: "Private Per-User History",
    desc: "Your uploaded records, extracted decisions, and outcome updates sync securely to your account.",
  },
];

export const LoginView: React.FC = () => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsSigningIn(true);
    try {
      await signInWithGooglePopup();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/popup-closed-by-user") {
        setErrorMsg("Sign-in window was closed before completing login.");
      } else if (code === "auth/popup-blocked") {
        setErrorMsg(
          "Your browser blocked the sign-in popup. Please allow popups for this site and try again."
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Unable to sign in with Google right now. Please try again."
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 relative overflow-hidden flex items-center justify-center p-5 sm:p-8">
      {/* Ambient Google Flow Aurora */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      >
        <div className="flow-aurora absolute -top-40 left-1/4 w-[620px] h-[620px] rounded-full bg-indigo-600/16 blur-[130px]" />
        <div className="flow-aurora absolute top-12 -right-24 w-[520px] h-[520px] rounded-full bg-cyan-500/14 blur-[120px]" />
        <div className="flow-aurora absolute -bottom-48 left-1/3 w-[560px] h-[440px] rounded-full bg-amber-500/8 blur-[130px]" />
      </div>

      <motion.main
        initial={{ opacity: 0, y: 14, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-white/10 bg-[#0D111A]/85 backdrop-blur-2xl shadow-2xl overflow-hidden"
      >
        {/* Left: Platform Value & Overview */}
        <section className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10 bg-[radial-gradient(ellipse_at_top_left,_rgba(56,189,248,0.12),_transparent_65%)]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-6 rounded-xs bg-gradient-to-b from-cyan-300 via-sky-400 to-indigo-500 shrink-0 shadow-[0_0_12px_rgba(34,211,238,0.45)]" />
              <span className="font-display text-lg font-bold tracking-tight text-white">
                DecisionTrace AI Lite
              </span>
            </div>

            <h1 className="mt-8 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-tight text-balance">
              Every Business Decision Has a Story.{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                Never Lose It.
              </span>
            </h1>

            <p className="mt-4 text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-xl">
              Sign in to access your personal enterprise decision intelligence
              workspace. Preserve management rationale, analyze corporate
              documents, and track real business outcomes across sessions.
            </p>

            <div className="mt-8 space-y-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                  >
                    <div className="w-9 h-9 rounded-lg bg-cyan-500/12 border border-cyan-400/25 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-cyan-300" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-white">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
              <span>User-isolated cloud storage</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Includes Apex Manufacturing Solutions sample scenarios</span>
          </div>
        </section>

        {/* Right: Authentication Card */}
        <section className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-center bg-[#121826]/70">
          <div className="space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 mb-2">
                <Lock className="w-3.5 h-3.5" />
                <span>Workspace Sign In</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-white">
                Access Your Account
              </h2>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Sign in with your Google account to save uploaded documents,
                extracted decisions, and outcome reviews privately to your
                profile.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isSigningIn}
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl text-sm font-semibold text-slate-950 bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 hover:from-cyan-200 hover:to-indigo-200 disabled:opacity-60 transition-all shadow-[0_0_28px_-6px_rgba(56,189,248,0.55)]"
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in with Google...</span>
                </>
              ) : (
                <>
                  <svg
                    aria-hidden="true"
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fill="#0f172a"
                      d="M21.8 12.23c0-.72-.06-1.42-.18-2.09H12v3.96h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.51z"
                    />
                    <path
                      fill="#0f172a"
                      d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.98-3.46.98-2.66 0-4.91-1.8-5.71-4.21H2.88v2.64A10.2 10.2 0 0 0 12 22z"
                    />
                    <path
                      fill="#0f172a"
                      d="M6.29 13.74a6.1 6.1 0 0 1 0-3.48V7.62H2.88a10.2 10.2 0 0 0 0 8.76l3.41-2.64z"
                    />
                    <path
                      fill="#0f172a"
                      d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 2.99 14.75 2 12 2A10.2 10.2 0 0 0 2.88 7.62l3.41 2.64C7.09 7.85 9.34 6.05 12 6.05z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-medium text-white">
                <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>What is saved to your account</span>
              </div>
              <ul className="space-y-1 text-slate-400 pl-6 list-disc">
                <li>Uploaded PDF, DOCX, XLSX, and TXT records</li>
                <li>AI-extracted decisions, rationale, and financial impact</li>
                <li>Recorded outcomes, review statuses, and workspace label</li>
              </ul>
            </div>
          </div>
        </section>
      </motion.main>
    </div>
  );
};
