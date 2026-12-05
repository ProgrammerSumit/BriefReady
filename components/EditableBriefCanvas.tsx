"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  History,
  ListChecks,
  MessageSquareMore,
  Plus,
  Quote,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  BriefDocument,
  ClientQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  MissingDecision,
  UnclearWording,
} from "@/types/brief";

type SectionFilter =
  | "all"
  | "confirmed"
  | "unclear"
  | "missing"
  | "deliverables"
  | "questions";

interface EditableBriefCanvasProps {
  brief: BriefDocument | null;
  onChangeBrief: (next: BriefDocument) => void;
  onHighlightQuote: (quote: string) => void;
  onCopyQuestions: () => void;
  questionsCopied: boolean;
  onSubmitAnswers: () => void;
  isGenerating: boolean;
  generationStage: "idle" | "goldfish" | "elephant";
}

function makeClientId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function EditableBriefCanvas({
  brief,
  onChangeBrief,
  onHighlightQuote,
  onCopyQuestions,
  questionsCopied,
  onSubmitAnswers,
  isGenerating,
  generationStage,
}: EditableBriefCanvasProps) {
  const [filter, setFilter] = useState<SectionFilter>("all");
  const [showTrace, setShowTrace] = useState(true);
  const [showClarifications, setShowClarifications] = useState(false);

  if (!brief) {
    return (
      <section
        aria-label="Draft brief workspace"
        className="flex min-h-[540px] flex-col justify-between rounded-xl border border-dashed border-[#D6CFC3] bg-white/75 p-8"
      >
        <div className="max-w-lg space-y-4">
          <h2 className="font-serif text-3xl tracking-tight text-[#171614]">
            Your structured draft brief will appear here.
          </h2>
          <p className="text-sm leading-relaxed text-[#5A564F]">
            Paste any client email, chat thread, or idea on the left and run{" "}
            <strong className="font-semibold text-[#171614]">
              Generate Draft Brief
            </strong>
            . Gemini&apos;s Goldfish and Elephant specialist prompts will audit
            the request without inventing requirements, then let you answer
            follow-up questions to refine it.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              Confirmed + Quoted
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5A564F]">
              Separates explicit scope from assumptions, each anchored to an
              exact verbatim quote.
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#92400E]">
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
              Unclear Wording &amp; Gaps
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5A564F]">
              Flags ambiguous phrases and missing decisions before anyone
              starts building the wrong thing.
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#171614]">
              <ListChecks className="h-4 w-4" strokeWidth={1.75} />
              Editable Deliverables
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5A564F]">
              Interactive checklist marking confirmed vs. TBD deliverables—edit
              anything inline.
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#3730A3]">
              <MessageSquareMore className="h-4 w-4" strokeWidth={1.75} />
              Interactive Q&amp;A Refinement
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5A564F]">
              Answer the client questions right inside the brief and re-run
              Gemini until all ambiguity is resolved.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const completedDeliverables = brief.deliverables.filter(
    (d) => d.completed
  ).length;
  const totalQuestions = brief.clientQuestions.length;
  const answeredQuestionsCount = brief.clientQuestions.filter(
    (q) => (q.answer || "").trim().length > 0
  ).length;
  const allQuestionsAnswered =
    totalQuestions > 0 && answeredQuestionsCount === totalQuestions;
  const roundNumber = brief.agentNotes.round || 1;
  const clarificationRounds = brief.clarificationRounds || [];

  function updateConfirmed(
    id: string,
    patch: Partial<ConfirmedRequirement>
  ) {
    if (!brief) return;
    onChangeBrief({
      ...brief,
      confirmedRequirements: brief.confirmedRequirements.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateUnclear(id: string, patch: Partial<UnclearWording>) {
    if (!brief) return;
    onChangeBrief({
      ...brief,
      unclearWording: brief.unclearWording.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateMissing(id: string, patch: Partial<MissingDecision>) {
    if (!brief) return;
    onChangeBrief({
      ...brief,
      missingDecisions: brief.missingDecisions.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateDeliverable(id: string, patch: Partial<DeliverableItem>) {
    if (!brief) return;
    onChangeBrief({
      ...brief,
      deliverables: brief.deliverables.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateQuestion(id: string, patch: Partial<ClientQuestion>) {
    if (!brief) return;
    onChangeBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  const showSection = (name: Exclude<SectionFilter, "all">) =>
    filter === "all" || filter === name;

  return (
    <section
      aria-label="Editable draft brief"
      className="flex flex-col rounded-xl border border-[#E5E0D8] bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04)]"
    >
      {/* Title & Summary */}
      <div className="border-b border-[#EFECE6] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7D776E]">
          <div className="flex items-center gap-2">
            <span>Editable Draft Brief</span>
            <span className="tabular-nums rounded-full border border-[#E5E0D8] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-semibold text-[#171614]">
              {roundNumber === 1
                ? "Initial Draft (Round 1)"
                : `Refined Brief (Round ${roundNumber})`}
            </span>
          </div>
          <span className="tabular-nums">
            Model: {brief.agentNotes.modelUsed}
          </span>
        </div>

        <input
          type="text"
          value={brief.projectTitle}
          onChange={(e) =>
            onChangeBrief({ ...brief, projectTitle: e.target.value })
          }
          aria-label="Project title"
          className="mt-2 w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 font-serif text-3xl tracking-tight text-[#171614] transition-colors hover:border-[#E5E0D8] focus:border-[#171614] focus:bg-[#FCFBF9] focus:outline-none"
        />

        <textarea
          value={brief.executiveSummary}
          onChange={(e) =>
            onChangeBrief({ ...brief, executiveSummary: e.target.value })
          }
          rows={2}
          aria-label="Executive summary"
          placeholder="Brief summary..."
          className="mt-2 w-full resize-y rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm leading-relaxed text-[#4A4741] transition-colors hover:border-[#E5E0D8] focus:border-[#171614] focus:bg-[#FCFBF9] focus:outline-none"
        />

        {/* Goldfish & Elephant Agent Trace */}
        <div className="mt-4 rounded-lg border border-[#E5E0D8] bg-[#FAF9F6]">
          <button
            type="button"
            onClick={() => setShowTrace((prev) => !prev)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-[#3D3A35]"
          >
            <span>
              Agent Trace:{" "}
              <span className="text-[#0F766E]">Goldfish Audit</span> +{" "}
              <span className="text-[#3730A3]">
                Elephant Memory (
                {brief.agentNotes.elephantAppliedPreferences.length} rules
                applied)
              </span>
            </span>
            {showTrace ? (
              <ChevronUp className="h-4 w-4 text-[#7D776E]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#7D776E]" />
            )}
          </button>

          {showTrace && (
            <div className="grid gap-3 border-t border-[#EAE5DC] px-3.5 py-3 text-xs sm:grid-cols-2">
              <div>
                <p className="font-semibold text-[#0F766E]">
                  Goldfish Audit Summary
                </p>
                <p className="mt-1 leading-relaxed text-[#4A4741]">
                  {brief.agentNotes.goldfishAuditSummary ||
                    "Audited original text strictly for explicit facts vs. gaps."}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#3730A3]">
                  Elephant Preferences Applied
                </p>
                {brief.agentNotes.elephantAppliedPreferences.length > 0 ? (
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#4A4741]">
                    {brief.agentNotes.elephantAppliedPreferences.map(
                      (pref, i) => (
                        <li key={i}>{pref}</li>
                      )
                    )}
                  </ul>
                ) : (
                  <p className="mt-1 text-[#7D776E]">
                    Standard brief defaults applied.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Answered Clarification Rounds History */}
        {clarificationRounds.length > 0 && (
          <div className="mt-2.5 rounded-lg border border-[#C7D2FE] bg-[#F8FAFF]">
            <button
              type="button"
              onClick={() => setShowClarifications((prev) => !prev)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-[#3730A3]"
            >
              <span className="inline-flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="tabular-nums">
                  Answered Clarifications ({clarificationRounds.length}{" "}
                  {clarificationRounds.length === 1 ? "round" : "rounds"}{" "}
                  folded into brief)
                </span>
              </span>
              {showClarifications ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showClarifications && (
              <div className="space-y-3 border-t border-[#E0E7FF] px-3.5 py-3 text-xs">
                {clarificationRounds.map((round) => (
                  <div key={round.round} className="space-y-1.5">
                    <p className="font-semibold text-[#3730A3]">
                      Round {round.round}
                    </p>
                    <ul className="space-y-1.5">
                      {round.items.map((qa, idx) => (
                        <li
                          key={idx}
                          className="rounded-md border border-[#E0E7FF] bg-white px-3 py-2"
                        >
                          <p className="font-medium text-[#171614]">
                            Q: {qa.question}
                          </p>
                          <p className="mt-0.5 text-[#3730A3]">
                            A: {qa.answer}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Section filter pills */}
        <div
          role="tablist"
          aria-label="Filter brief sections"
          className="mt-4 flex flex-wrap gap-1.5"
        >
          {(
            [
              { id: "all", label: "All Sections" },
              {
                id: "confirmed",
                label: `Confirmed (${brief.confirmedRequirements.length})`,
              },
              {
                id: "unclear",
                label: `Unclear (${brief.unclearWording.length})`,
              },
              {
                id: "missing",
                label: `Missing (${brief.missingDecisions.length})`,
              },
              {
                id: "deliverables",
                label: `Deliverables (${completedDeliverables}/${brief.deliverables.length})`,
              },
              {
                id: "questions",
                label: `Client Questions (${brief.clientQuestions.length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`tabular-nums rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                filter === tab.id
                  ? "border-[#171614] bg-[#171614] text-[#FAF8F5]"
                  : "border-[#E5E0D8] bg-[#FAF9F6] text-[#4A4741] hover:border-[#C9C1B4] hover:text-[#171614]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body Sections */}
      <div className="divide-y divide-[#EFECE6]">
        {/* 1. Confirmed Requirements */}
        {showSection("confirmed") && (
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className="h-4 w-4 text-[#166534]"
                  strokeWidth={2}
                />
                <h3 className="text-sm font-semibold text-[#171614]">
                  Confirmed Requirements
                </h3>
                <span className="tabular-nums rounded-full bg-[#ECFDF5] px-2 py-0.5 text-xs font-medium text-[#166534]">
                  {brief.confirmedRequirements.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeBrief({
                    ...brief,
                    confirmedRequirements: [
                      ...brief.confirmedRequirements,
                      {
                        id: makeClientId("req"),
                        title: "New confirmed requirement",
                        detail: "Describe what was explicitly confirmed.",
                        quote: "",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#3D3A35] transition-colors hover:bg-[#F6F4EF]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Add item
              </button>
            </div>

            <div className="mt-3.5 space-y-3">
              {brief.confirmedRequirements.length === 0 && (
                <p className="text-xs italic text-[#7D776E]">
                  No confirmed requirements yet. Click &ldquo;Add item&rdquo; to
                  record one.
                </p>
              )}
              {brief.confirmedRequirements.map((item) => {
                const isFromClarification = item.quote
                  .trim()
                  .startsWith("[Clarification");
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[#D1FAE5] bg-[#F7FDF9] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          updateConfirmed(item.id, { title: e.target.value })
                        }
                        aria-label="Requirement title"
                        className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-[#171614] hover:border-[#A7F3D0] focus:border-[#166534] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChangeBrief({
                            ...brief,
                            confirmedRequirements:
                              brief.confirmedRequirements.filter(
                                (r) => r.id !== item.id
                              ),
                          })
                        }
                        aria-label="Delete requirement"
                        className="shrink-0 rounded p-1 text-[#6E6961] transition-colors hover:bg-[#FFF1F2] hover:text-[#9F1239]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>

                    <textarea
                      value={item.detail}
                      onChange={(e) =>
                        updateConfirmed(item.id, { detail: e.target.value })
                      }
                      rows={2}
                      aria-label="Requirement detail"
                      className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-xs leading-relaxed text-[#3D3A35] hover:border-[#A7F3D0] focus:border-[#166534] focus:bg-white focus:outline-none"
                    />

                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#DCFCE7] pt-2">
                      {isFromClarification ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#3730A3]">
                          From Q&amp;A
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!item.quote.trim()}
                          onClick={() => onHighlightQuote(item.quote)}
                          title="Highlight this quote in the original request"
                          className="inline-flex shrink-0 items-center gap-1 rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#166534] transition-colors hover:bg-[#D1FAE5] disabled:opacity-40"
                        >
                          <Search className="h-3 w-3" strokeWidth={1.75} />
                          Locate quote
                        </button>
                      )}
                      <input
                        type="text"
                        value={item.quote}
                        onChange={(e) =>
                          updateConfirmed(item.id, { quote: e.target.value })
                        }
                        placeholder="Verbatim quote from original request..."
                        aria-label="Source quote"
                        className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-[#14532D] placeholder:text-[#86EFAC] hover:border-[#A7F3D0] focus:border-[#166534] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. Unclear Wording */}
        {showSection("unclear") && (
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className="h-4 w-4 text-[#B45309]"
                  strokeWidth={2}
                />
                <h3 className="text-sm font-semibold text-[#171614]">
                  Unclear Wording
                </h3>
                <span className="tabular-nums rounded-full bg-[#FFFBEB] px-2 py-0.5 text-xs font-medium text-[#92400E]">
                  {brief.unclearWording.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeBrief({
                    ...brief,
                    unclearWording: [
                      ...brief.unclearWording,
                      {
                        id: makeClientId("unclear"),
                        phrase: "Ambiguous phrase",
                        quote: "",
                        ambiguity: "Explain what could be misinterpreted.",
                        clarificationNeeded:
                          "What specific answer is needed?",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#3D3A35] transition-colors hover:bg-[#F6F4EF]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Add item
              </button>
            </div>

            <div className="mt-3.5 space-y-3">
              {brief.unclearWording.length === 0 && (
                <p className="text-xs text-[#166534]">
                  No unclear wording remaining.
                </p>
              )}
              {brief.unclearWording.map((item) => {
                const isFromClarification = (item.quote || "")
                  .trim()
                  .startsWith("[Clarification");
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[#FDE68A] bg-[#FFFDF7] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-1 items-center gap-2">
                        <Quote
                          className="h-3.5 w-3.5 shrink-0 text-[#B45309]"
                          strokeWidth={1.75}
                        />
                        <input
                          type="text"
                          value={item.phrase}
                          onChange={(e) =>
                            updateUnclear(item.id, { phrase: e.target.value })
                          }
                          aria-label="Unclear phrase"
                          className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 font-mono text-xs font-semibold text-[#92400E] hover:border-[#FCD34D] focus:border-[#B45309] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeBrief({
                            ...brief,
                            unclearWording: brief.unclearWording.filter(
                              (u) => u.id !== item.id
                            ),
                          })
                        }
                        aria-label="Delete unclear wording"
                        className="shrink-0 rounded p-1 text-[#6E6961] transition-colors hover:bg-[#FFF1F2] hover:text-[#9F1239]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>

                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <div>
                        <span className="block text-[11px] font-medium text-[#7D776E]">
                          Why it&apos;s ambiguous
                        </span>
                        <textarea
                          value={item.ambiguity}
                          onChange={(e) =>
                            updateUnclear(item.id, {
                              ambiguity: e.target.value,
                            })
                          }
                          rows={2}
                          className="mt-0.5 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-xs leading-relaxed text-[#3D3A35] hover:border-[#FCD34D] focus:border-[#B45309] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <span className="block text-[11px] font-medium text-[#7D776E]">
                          Clarification needed
                        </span>
                        <textarea
                          value={item.clarificationNeeded}
                          onChange={(e) =>
                            updateUnclear(item.id, {
                              clarificationNeeded: e.target.value,
                            })
                          }
                          rows={2}
                          className="mt-0.5 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-xs leading-relaxed text-[#3D3A35] hover:border-[#FCD34D] focus:border-[#B45309] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#FEF3C7] pt-2">
                      {isFromClarification ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#3730A3]">
                          From Q&amp;A
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!item.quote.trim() && !item.phrase.trim()}
                          onClick={() =>
                            onHighlightQuote(item.quote || item.phrase)
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-medium text-[#92400E] transition-colors hover:bg-[#FDE68A] disabled:opacity-40"
                        >
                          <Search className="h-3 w-3" strokeWidth={1.75} />
                          Locate quote
                        </button>
                      )}
                      <input
                        type="text"
                        value={item.quote}
                        onChange={(e) =>
                          updateUnclear(item.id, { quote: e.target.value })
                        }
                        placeholder="Exact verbatim substring..."
                        aria-label="Unclear wording quote"
                        className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-[#78350F] hover:border-[#FCD34D] focus:border-[#B45309] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Missing Decisions */}
        {showSection("missing") && (
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle
                  className="h-4 w-4 text-[#9F1239]"
                  strokeWidth={2}
                />
                <h3 className="text-sm font-semibold text-[#171614]">
                  Missing Decisions
                </h3>
                <span className="tabular-nums rounded-full bg-[#FFF1F2] px-2 py-0.5 text-xs font-medium text-[#9F1239]">
                  {brief.missingDecisions.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeBrief({
                    ...brief,
                    missingDecisions: [
                      ...brief.missingDecisions,
                      {
                        id: makeClientId("missing"),
                        topic: "Undecided scope topic",
                        whyItMatters: "Explain why this blocks build/cost.",
                        suggestedOptions: "Option A vs. Option B",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#3D3A35] transition-colors hover:bg-[#F6F4EF]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Add item
              </button>
            </div>

            <div className="mt-3.5 space-y-3">
              {brief.missingDecisions.length === 0 && (
                <p className="text-xs text-[#166534]">
                  No missing decisions remaining.
                </p>
              )}
              {brief.missingDecisions.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#FECDD3] bg-[#FFFAFB] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <input
                      type="text"
                      value={item.topic}
                      onChange={(e) =>
                        updateMissing(item.id, { topic: e.target.value })
                      }
                      aria-label="Missing decision topic"
                      className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-[#171614] hover:border-[#FDA4AF] focus:border-[#9F1239] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeBrief({
                          ...brief,
                          missingDecisions: brief.missingDecisions.filter(
                            (m) => m.id !== item.id
                          ),
                        })
                      }
                      aria-label="Delete missing decision"
                      className="shrink-0 rounded p-1 text-[#6E6961] transition-colors hover:bg-[#FFE4E6] hover:text-[#9F1239]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                    <div>
                      <span className="block text-[11px] font-medium text-[#7D776E]">
                        Why it matters
                      </span>
                      <textarea
                        value={item.whyItMatters}
                        onChange={(e) =>
                          updateMissing(item.id, {
                            whyItMatters: e.target.value,
                          })
                        }
                        rows={2}
                        className="mt-0.5 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-xs leading-relaxed text-[#3D3A35] hover:border-[#FDA4AF] focus:border-[#9F1239] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-[#7D776E]">
                        Suggested options to decide
                      </span>
                      <textarea
                        value={item.suggestedOptions}
                        onChange={(e) =>
                          updateMissing(item.id, {
                            suggestedOptions: e.target.value,
                          })
                        }
                        rows={2}
                        className="mt-0.5 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-xs leading-relaxed text-[#3D3A35] hover:border-[#FDA4AF] focus:border-[#9F1239] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Deliverables Checklist */}
        {showSection("deliverables") && (
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks
                  className="h-4 w-4 text-[#171614]"
                  strokeWidth={2}
                />
                <h3 className="text-sm font-semibold text-[#171614]">
                  Deliverables Checklist
                </h3>
                <span className="tabular-nums rounded-full bg-[#F3F0EA] px-2 py-0.5 text-xs font-medium text-[#3D3A35]">
                  {completedDeliverables} / {brief.deliverables.length} done
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeBrief({
                    ...brief,
                    deliverables: [
                      ...brief.deliverables,
                      {
                        id: makeClientId("deliv"),
                        title: "New deliverable item",
                        category: "Frontend",
                        status: "confirmed",
                        completed: false,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#3D3A35] transition-colors hover:bg-[#F6F4EF]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Add deliverable
              </button>
            </div>

            <ul className="mt-3.5 space-y-2">
              {brief.deliverables.length === 0 && (
                <li className="text-xs italic text-[#7D776E]">
                  No deliverables yet. Click &ldquo;Add deliverable&rdquo; to
                  create one.
                </li>
              )}
              {brief.deliverables.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E5E0D8] bg-[#FCFBF9] px-3 py-2.5"
                >
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={(e) =>
                      updateDeliverable(item.id, {
                        completed: e.target.checked,
                      })
                    }
                    aria-label={`Mark "${item.title}" complete`}
                    className="h-4 w-4 rounded border-[#C9C1B4] accent-[#171614]"
                  />

                  <input
                    type="text"
                    value={item.category}
                    onChange={(e) =>
                      updateDeliverable(item.id, { category: e.target.value })
                    }
                    aria-label="Deliverable category"
                    className="w-28 rounded border border-[#E5E0D8] bg-white px-2 py-0.5 text-[11px] font-medium text-[#5A564F] focus:border-[#171614] focus:outline-none"
                  />

                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      updateDeliverable(item.id, { title: e.target.value })
                    }
                    aria-label="Deliverable title"
                    className={`min-w-[180px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm hover:border-[#E5E0D8] focus:border-[#171614] focus:bg-white focus:outline-none ${
                      item.completed
                        ? "text-[#7D776E] line-through"
                        : "text-[#171614]"
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      updateDeliverable(item.id, {
                        status: item.status === "confirmed" ? "tbd" : "confirmed",
                      })
                    }
                    title="Toggle Confirmed vs TBD status"
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      item.status === "confirmed"
                        ? "bg-[#ECFDF5] text-[#166534] hover:bg-[#D1FAE5]"
                        : "bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]"
                    }`}
                  >
                    {item.status === "confirmed" ? "Confirmed" : "TBD"}
                  </button>

                  {item.sourceQuote &&
                    !item.sourceQuote.trim().startsWith("[Clarification") && (
                      <button
                        type="button"
                        onClick={() =>
                          onHighlightQuote(item.sourceQuote as string)
                        }
                        title={`Locate source quote: "${item.sourceQuote}"`}
                        className="rounded p-1 text-[#5A564F] transition-colors hover:bg-[#EFECE6] hover:text-[#171614]"
                      >
                        <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() =>
                      onChangeBrief({
                        ...brief,
                        deliverables: brief.deliverables.filter(
                          (d) => d.id !== item.id
                        ),
                      })
                    }
                    aria-label="Delete deliverable"
                    className="rounded p-1 text-[#7D776E] transition-colors hover:bg-[#FFF1F2] hover:text-[#9F1239]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 5. Questions for the Client (with answer inputs + refine submission) */}
        {showSection("questions") && (
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquareMore
                  className="h-4 w-4 text-[#3730A3]"
                  strokeWidth={2}
                />
                <h3 className="text-sm font-semibold text-[#171614]">
                  Questions for the Client
                </h3>
                <span className="tabular-nums rounded-full bg-[#EEF2FF] px-2 py-0.5 text-xs font-medium text-[#3730A3]">
                  {answeredQuestionsCount} / {totalQuestions} answered
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCopyQuestions}
                  disabled={brief.clientQuestions.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#3730A3] transition-colors hover:bg-[#E0E7FF] disabled:opacity-40"
                >
                  {questionsCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                      Questions Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Copy Questions
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeBrief({
                      ...brief,
                      clientQuestions: [
                        ...brief.clientQuestions,
                        {
                          id: makeClientId("q"),
                          question: "New question for the client?",
                          priority: "medium",
                          linkedTo: "General scope",
                          reason: "Explain why this answer is helpful.",
                          answer: "",
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#3D3A35] transition-colors hover:bg-[#F6F4EF]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Add question
                </button>
              </div>
            </div>

            <div className="mt-3.5 space-y-3">
              {brief.clientQuestions.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-3 text-xs text-[#166534]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>
                    All clear! No open questions remain—Goldfish and Elephant
                    found no unresolved gaps in this brief.
                  </span>
                </div>
              ) : (
                brief.clientQuestions.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[#E0E7FF] bg-[#FAFBFD] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-1 items-start gap-2">
                        <span className="tabular-nums mt-1 text-xs font-semibold text-[#3730A3]">
                          {idx + 1}.
                        </span>
                        <textarea
                          value={item.question}
                          onChange={(e) =>
                            updateQuestion(item.id, {
                              question: e.target.value,
                            })
                          }
                          rows={2}
                          aria-label={`Client question ${idx + 1}`}
                          className="w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-[#171614] hover:border-[#C7D2FE] focus:border-[#3730A3] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuestion(item.id, {
                              priority:
                                item.priority === "high" ? "medium" : "high",
                            })
                          }
                          title="Toggle question priority"
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                            item.priority === "high"
                              ? "bg-[#FFF1F2] text-[#9F1239] hover:bg-[#FFE4E6]"
                              : "bg-[#F3F0EA] text-[#5A564F] hover:bg-[#E5E0D8]"
                          }`}
                        >
                          {item.priority === "high" ? "High" : "Medium"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeBrief({
                              ...brief,
                              clientQuestions: brief.clientQuestions.filter(
                                (q) => q.id !== item.id
                              ),
                            })
                          }
                          aria-label="Delete question"
                          className="rounded p-1 text-[#7D776E] transition-colors hover:bg-[#FFF1F2] hover:text-[#9F1239]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#E0E7FF] pt-2 text-xs">
                      <span className="text-[11px] font-medium text-[#7D776E]">
                        Tied to:
                      </span>
                      <input
                        type="text"
                        value={item.linkedTo}
                        onChange={(e) =>
                          updateQuestion(item.id, { linkedTo: e.target.value })
                        }
                        aria-label="Linked gap"
                        className="w-40 rounded border border-[#E0E7FF] bg-white px-2 py-0.5 text-[11px] font-medium text-[#3730A3] focus:border-[#3730A3] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={item.reason}
                        onChange={(e) =>
                          updateQuestion(item.id, { reason: e.target.value })
                        }
                        placeholder="Why we're asking..."
                        aria-label="Reason for question"
                        className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-[11px] text-[#5A564F] hover:border-[#C7D2FE] focus:border-[#3730A3] focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Per-question Answer Input */}
                    <div className="mt-2.5">
                      <label className="block text-[11px] font-semibold text-[#3730A3]">
                        Answer
                      </label>
                      <textarea
                        value={item.answer ?? ""}
                        onChange={(e) =>
                          updateQuestion(item.id, { answer: e.target.value })
                        }
                        rows={2}
                        placeholder="Type your answer or the client's reply here..."
                        aria-label={`Answer to question ${idx + 1}`}
                        className="mt-1 w-full resize-y rounded-lg border border-[#D4D8E8] bg-white px-3 py-2 text-xs leading-relaxed text-[#171614] placeholder:text-[#9A948A] focus:border-[#3730A3] focus:outline-none"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Submit Answers & Refine Brief Bar */}
            {totalQuestions > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C7D2FE] bg-[#F5F7FF] px-4 py-3">
                <p className="tabular-nums text-xs text-[#3D3A35]">
                  {allQuestionsAnswered ? (
                    <span className="font-semibold text-[#166534]">
                      All {totalQuestions} questions answered—ready to refine
                      your brief.
                    </span>
                  ) : (
                    <span>
                      Answered <strong>{answeredQuestionsCount}</strong> of{" "}
                      <strong>{totalQuestions}</strong> questions. Answer them
                      above and submit to resolve ambiguities.
                    </span>
                  )}
                </p>

                <button
                  type="button"
                  onClick={onSubmitAnswers}
                  disabled={isGenerating || answeredQuestionsCount === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3730A3] px-4 py-2 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(55,48,163,0.2)] transition-colors hover:bg-[#312E81] disabled:cursor-not-allowed disabled:bg-[#B8B4D4]"
                >
                  {isGenerating ? (
                    <>
                      <Sparkles
                        className="h-3.5 w-3.5 animate-spin"
                        strokeWidth={1.75}
                      />
                      <span>
                        {generationStage === "elephant"
                          ? "Elephant updating brief..."
                          : "Goldfish re-auditing answers..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>
                        {allQuestionsAnswered
                          ? "Submit All Answers & Refine Brief"
                          : `Submit ${answeredQuestionsCount} Answer${
                              answeredQuestionsCount === 1 ? "" : "s"
                            } & Refine Brief`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
