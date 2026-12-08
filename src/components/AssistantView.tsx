import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  AlertCircle,
  RotateCcw,
  FileSearch,
} from "lucide-react";
import {
  AssistantMessage,
  BusinessDecision,
  BusinessDocument,
} from "../types/decision";

interface AssistantViewProps {
  decisions: BusinessDecision[];
  documents: BusinessDocument[];
  onSelectDecisionById: (id: string) => void;
}

interface PromptGroup {
  label: string;
  prompts: string[];
}

const PROMPT_GROUPS: PromptGroup[] = [
  {
    label: "Procurement & Capital",
    prompts: [
      "Why was Supplier ABC selected?",
      "Why was Project Alpha rejected?",
      "Which factors influenced the last investment decision?",
    ],
  },
  {
    label: "Operations & Strategy",
    prompts: [
      "What were the reasons for changing the production process?",
      "Did the previous business strategy achieve its expected outcome?",
    ],
  },
  {
    label: "Evidence & Conflicts",
    prompts: [
      "What evidence supports this management decision?",
      "Are there conflicting decisions in previous business records?",
    ],
  },
];

const FEATURED_STARTERS = [
  {
    title: "Supplier Selection Rationale",
    question: "Why was Supplier ABC selected?",
  },
  {
    title: "Capital Rejection Factors",
    question: "Why was Project Alpha rejected?",
  },
  {
    title: "Production Workflow Shift",
    question: "What were the reasons for changing the production process?",
  },
  {
    title: "Policy Conflict Check",
    question: "Are there conflicting decisions in previous business records?",
  },
];

function renderInlineTokens(
  text: string,
  decisions: BusinessDecision[],
  onSelectDecisionById: (id: string) => void
): React.ReactNode[] {
  // Split by **bold**, [DEC-xxx], DEC-xxx, or DOC-xxx tokens
  const tokenRegex =
    /(\*\*[^*]+\*\*|\[?(?:DEC|DOC)-[A-Za-z0-9-]+\]?)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      const inner = part.slice(2, -2);
      return (
        <strong key={idx} className="font-semibold text-white">
          {renderInlineTokens(inner, decisions, onSelectDecisionById)}
        </strong>
      );
    }

    const cleanToken = part.replace(/[[\]]/g, "");
    if (/^DEC-[A-Za-z0-9-]+$/i.test(cleanToken)) {
      const normalized = cleanToken.toUpperCase();
      const exists = decisions.some((d) => d.id.toUpperCase() === normalized);
      if (exists) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectDecisionById(normalized)}
            className="font-mono text-[13px] text-cyan-300 hover:text-cyan-200 underline decoration-cyan-400/40 underline-offset-2 font-medium transition-colors mx-0.5"
          >
            {normalized}
          </button>
        );
      }
      return (
        <span key={idx} className="font-mono text-[13px] text-cyan-300">
          {normalized}
        </span>
      );
    }

    if (/^DOC-[A-Za-z0-9-]+$/i.test(cleanToken)) {
      return (
        <span key={idx} className="font-mono text-[13px] text-sky-300">
          {cleanToken.toUpperCase()}
        </span>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedResponse: React.FC<{
  content: string;
  decisions: BusinessDecision[];
  onSelectDecisionById: (id: string) => void;
}> = ({ content, decisions, onSelectDecisionById }) => {
  const lines = content.split("\n");

  return (
    <div className="space-y-2.5 text-[15px] leading-[1.68] text-slate-200 max-w-[68ch]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" aria-hidden="true" />;
        }

        // Heading lines (### Title or **Heading:**)
        if (/^#{1,3}\s+/.test(line)) {
          const headingText = line.replace(/^#{1,3}\s+/, "");
          return (
            <h4
              key={idx}
              className="font-display text-[15px] font-semibold text-white pt-1.5"
            >
              {renderInlineTokens(headingText, decisions, onSelectDecisionById)}
            </h4>
          );
        }

        // Bullet list items (- , * , • )
        if (/^[-*•]\s+/.test(line)) {
          const itemText = line.replace(/^[-*•]\s+/, "");
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-cyan-400/85 mt-[10px] shrink-0"
              />
              <span className="flex-1">
                {renderInlineTokens(itemText, decisions, onSelectDecisionById)}
              </span>
            </div>
          );
        }

        // Numbered list items (1. , 2. )
        const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="font-mono text-xs font-semibold text-cyan-300 mt-[5px] shrink-0 tabular-nums">
                {numMatch[1]}.
              </span>
              <span className="flex-1">
                {renderInlineTokens(
                  numMatch[2],
                  decisions,
                  onSelectDecisionById
                )}
              </span>
            </div>
          );
        }

        return (
          <p key={idx}>
            {renderInlineTokens(line, decisions, onSelectDecisionById)}
          </p>
        );
      })}
    </div>
  );
};

export const AssistantView: React.FC<AssistantViewProps> = ({
  decisions,
  documents,
  onSelectDecisionById,
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 50);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          history: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          decisions,
          documents,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to query AI Decision Assistant.");
      }

      const assistantMsg: AssistantMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.answer || "No response generated.",
        citedDecisionIds: Array.isArray(data.citedDecisionIds)
          ? data.citedDecisionIds
          : [],
        citedDocumentIds: Array.isArray(data.citedDocumentIds)
          ? data.citedDocumentIds
          : [],
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Assistant request failed."
      );
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 60);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuestion(input);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted frames
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Categorized Executive Prompt Library */}
      <aside className="lg:col-span-4 bg-[#121826]/75 backdrop-blur-md border border-white/10 rounded-2xl p-5 flex flex-col justify-between space-y-5">
        <div className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Executive Query Prompts
            </h2>
            <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
              Launch a grounded inquiry across documented rationale, supporting
              evidence, and policy conflicts.
            </p>
          </div>

          <div className="space-y-4">
            {PROMPT_GROUPS.map((group) => (
              <div key={group.label} className="space-y-2">
                <div className="text-xs font-medium text-cyan-300/90">
                  {group.label}
                </div>
                <div className="space-y-1.5">
                  {group.prompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isLoading}
                      onClick={() => sendQuestion(q)}
                      className="group w-full flex items-center justify-between gap-2 text-left px-3.5 py-2.5 text-[13px] font-medium text-slate-200 hover:text-white bg-white/[0.03] hover:bg-cyan-500/10 border border-white/[0.08] hover:border-cyan-400/35 rounded-xl transition-all duration-200 disabled:opacity-50"
                    >
                      <span className="leading-snug">{q}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 shrink-0 transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 text-xs text-slate-400 leading-relaxed">
          Answers are strictly grounded in{" "}
          <span className="text-slate-200 font-medium tabular-nums">
            {decisions.length}
          </span>{" "}
          saved decisions{" "}
          <span aria-hidden="true" className="mx-1 text-slate-600">
            ·
          </span>{" "}
          <span className="text-slate-200 font-medium tabular-nums">
            {documents.length}
          </span>{" "}
          source documents. Missing evidence is always disclosed clearly.
        </div>
      </aside>

      {/* Right: Flow Studio Conversational Analyst */}
      <section className="lg:col-span-8 bg-[#121826]/80 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden flex flex-col min-h-[660px] h-[calc(100vh-11.5rem)] max-h-[760px] relative">
        {/* Top Studio Bar */}
        <div className="px-6 py-4 border-b border-white/10 bg-white/[0.02] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/25 via-sky-500/20 to-indigo-500/25 border border-cyan-400/30 flex items-center justify-center shrink-0">
              <FileSearch className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-white truncate">
                Decision Intelligence Analyst
              </h2>
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <span>Evidence-grounded reasoning</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {decisions.length} records active
                </span>
              </div>
            </div>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Thread</span>
            </button>
          )}
        </div>

        {/* Messages or Studio Welcome Stage */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-6 py-6 space-y-6"
        >
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="h-full flex flex-col justify-center max-w-2xl mx-auto py-4 space-y-6"
            >
              <div className="space-y-2.5">
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight text-balance">
                  Trace the story behind{" "}
                  <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                    every business decision.
                  </span>
                </h3>
                <p className="text-[15px] text-slate-400 leading-relaxed">
                  Ask about supplier approvals, rejected machinery investments,
                  operational workflow shifts, financial outcomes, or potential
                  conflicts across your organization’s records.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FEATURED_STARTERS.map((starter) => (
                  <button
                    key={starter.question}
                    type="button"
                    disabled={isLoading}
                    onClick={() => sendQuestion(starter.question)}
                    className="group text-left p-4 rounded-xl bg-white/[0.035] hover:bg-white/[0.07] border border-white/10 hover:border-cyan-400/35 transition-all duration-200"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-cyan-300">
                        {starter.title}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-colors shrink-0" />
                    </div>
                    <div className="mt-1.5 text-sm font-medium text-slate-100 leading-snug">
                      {starter.question}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  {isUser ? (
                    <div className="max-w-xl">
                      <div className="text-[11px] text-slate-500 mb-1.5 text-right font-mono tabular-nums">
                        Executive Query · {msg.timestamp}
                      </div>
                      <div className="rounded-2xl px-5 py-3.5 text-[15px] font-medium leading-relaxed text-white bg-gradient-to-br from-cyan-500/20 via-sky-500/15 to-indigo-500/20 border border-cyan-400/30 shadow-lg shadow-cyan-950/20">
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div className="w-full max-w-3xl space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-xs text-slate-400 font-medium flex items-center gap-2">
                          <span className="font-display text-slate-200">
                            DecisionTrace Analyst
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {msg.timestamp}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition-colors"
                          aria-label="Copy response"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-300">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="rounded-2xl px-5 py-4 bg-white/[0.035] border border-white/[0.09]">
                        <FormattedResponse
                          content={msg.content}
                          decisions={decisions}
                          onSelectDecisionById={onSelectDecisionById}
                        />

                        {((msg.citedDecisionIds &&
                          msg.citedDecisionIds.length > 0) ||
                          (msg.citedDocumentIds &&
                            msg.citedDocumentIds.length > 0)) && (
                          <div className="mt-4 pt-3.5 border-t border-white/[0.08] space-y-2 text-xs">
                            {msg.citedDecisionIds &&
                              msg.citedDecisionIds.length > 0 && (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                  <span className="text-slate-400">
                                    Referenced Decisions:
                                  </span>
                                  {msg.citedDecisionIds.map((cid) => {
                                    const cleanId = cid.replace(/[[\]]/g, "");
                                    const matched = decisions.find(
                                      (d) => d.id === cleanId
                                    );
                                    return (
                                      <button
                                        key={cid}
                                        type="button"
                                        onClick={() =>
                                          onSelectDecisionById(cleanId)
                                        }
                                        className="inline-flex items-center gap-1 font-mono text-cyan-300 hover:text-cyan-200 hover:underline font-medium transition-colors"
                                      >
                                        <span>
                                          {cleanId}
                                          {matched
                                            ? ` (${matched.title.slice(0, 32)}…)`
                                            : ""}
                                        </span>
                                        <ArrowUpRight className="w-3 h-3" />
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                            {msg.citedDocumentIds &&
                              msg.citedDocumentIds.length > 0 && (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <span className="text-slate-400">
                                    Source Documents:
                                  </span>
                                  {msg.citedDocumentIds.map((docId) => {
                                    const cleanId = docId.replace(/[[\]]/g, "");
                                    const matchedDoc = documents.find(
                                      (d) => d.id === cleanId
                                    );
                                    return (
                                      <span
                                        key={docId}
                                        className="font-mono text-sky-300"
                                      >
                                        {cleanId}
                                        {matchedDoc
                                          ? ` (${matchedDoc.title})`
                                          : ""}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}

          {isLoading && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2.5 text-sm text-slate-300 bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 w-fit"
            >
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400 shrink-0" />
              <span>Tracing decision records and source evidence...</span>
            </motion.div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mx-6 mb-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Flow Studio Floating Prompt Dock */}
        <div className="p-4 border-t border-white/10 bg-[#0A0E17]/80 shrink-0">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-white/15 bg-[#0D131F]/90 focus-within:border-cyan-400/55 focus-within:shadow-[0_0_24px_-6px_rgba(34,211,238,0.28)] transition-all duration-200 p-3"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Ask a question about business decisions and uploaded documents"
              placeholder="Ask about supplier selection, CapEx rejections, outcomes, or conflicting records..."
              className="w-full resize-none bg-transparent px-1.5 py-1 text-[15px] leading-relaxed text-white placeholder:text-slate-500 focus:outline-none max-h-36"
            />
            <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                Enter to send · Shift+Enter for new line
              </span>
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-cyan-600 via-sky-600 to-indigo-600 hover:from-cyan-500 hover:via-sky-500 hover:to-indigo-500 disabled:opacity-40 rounded-xl transition-all shadow-lg shadow-cyan-950/40 whitespace-nowrap shrink-0"
              >
                <span>Ask Analyst</span>
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
};

