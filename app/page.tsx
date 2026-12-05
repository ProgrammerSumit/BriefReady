"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  KeyRound,
} from "lucide-react";
import { EditableBriefCanvas } from "@/components/EditableBriefCanvas";
import { ElephantMemoryPanel } from "@/components/ElephantMemoryPanel";
import { OriginalRequestPanel } from "@/components/OriginalRequestPanel";
import { briefToMarkdown, questionsToEmailText } from "@/lib/brief-utils";
import { DEFAULT_ELEPHANT_PREFERENCES } from "@/lib/samples";
import type {
  BriefDocument,
  ClarificationRound,
  ElephantPreferences,
} from "@/types/brief";

const PREFS_STORAGE_KEY = "briefready.elephant.v1";
const DRAFT_STORAGE_KEY = "briefready.draft.v1";

export default function BriefReadyPage() {
  const [requestText, setRequestText] = useState("");
  const [brief, setBrief] = useState<BriefDocument | null>(null);
  const [preferences, setPreferences] = useState<ElephantPreferences>(
    DEFAULT_ELEPHANT_PREFERENCES
  );
  const [showElephantMemory, setShowElephantMemory] = useState(false);

  const [viewMode, setViewMode] = useState<"edit" | "quoted">("edit");
  const [activeQuote, setActiveQuote] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState<
    "idle" | "goldfish" | "elephant"
  >("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [apiHealth, setApiHealth] = useState<{
    checked: boolean;
    configured: boolean;
    model: string;
  }>({ checked: false, configured: false, model: "gemini-3.5-flash-lite" });

  const [briefCopied, setBriefCopied] = useState(false);
  const [questionsCopied, setQuestionsCopied] = useState(false);

  // Restore Elephant Memory & last draft from localStorage
  useEffect(() => {
    try {
      const savedPrefs = localStorage.getItem(PREFS_STORAGE_KEY);
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs) as Partial<ElephantPreferences>;
        setPreferences({
          roleStyle:
            parsed.roleStyle ?? DEFAULT_ELEPHANT_PREFERENCES.roleStyle,
          strictness:
            parsed.strictness ?? DEFAULT_ELEPHANT_PREFERENCES.strictness,
          briefTone:
            parsed.briefTone ?? DEFAULT_ELEPHANT_PREFERENCES.briefTone,
          customRules: Array.isArray(parsed.customRules)
            ? parsed.customRules
            : DEFAULT_ELEPHANT_PREFERENCES.customRules,
        });
      }

      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) {
        const parsedBrief = JSON.parse(savedDraft) as BriefDocument;
        if (parsedBrief?.originalRequest) {
          setBrief({
            ...parsedBrief,
            clarificationRounds: Array.isArray(parsedBrief.clarificationRounds)
              ? parsedBrief.clarificationRounds
              : [],
            agentNotes: {
              ...parsedBrief.agentNotes,
              round: parsedBrief.agentNotes?.round || 1,
            },
          });
          setRequestText(parsedBrief.originalRequest);
          setViewMode("quoted");
        }
      }
    } catch {
      // Ignore corrupted local storage and keep defaults
    }
  }, []);

  // Persist Elephant preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota issues
    }
  }, [preferences]);

  // Persist active edited draft
  useEffect(() => {
    try {
      if (brief) {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(brief));
      } else {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [brief]);

  // Check API key health on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { configured?: boolean; model?: string }) => {
        if (!cancelled) {
          setApiHealth({
            checked: true,
            configured: Boolean(data.configured),
            model: data.model || "gemini-3.5-flash-lite",
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiHealth((prev) => ({ ...prev, checked: true }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function runBriefGeneration(
    sourceText: string,
    clarificationRounds: ClarificationRound[]
  ) {
    setErrorMessage(null);
    setActiveQuote(null);
    setIsGenerating(true);
    setGenerationStage("goldfish");

    const stageTimer = window.setTimeout(() => {
      setGenerationStage("elephant");
    }, 2400);

    try {
      const response = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText: sourceText,
          preferences,
          clarificationRounds,
        }),
      });

      const payload = (await response.json()) as {
        brief?: BriefDocument;
        error?: string;
      };

      if (!response.ok || !payload.brief) {
        throw new Error(
          payload.error || "Could not generate brief. Please try again."
        );
      }

      setBrief(payload.brief);
      setViewMode("quoted");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unexpected error generating brief."
      );
    } finally {
      window.clearTimeout(stageTimer);
      setIsGenerating(false);
      setGenerationStage("idle");
    }
  }

  async function handleGenerate() {
    if (!requestText.trim() || isGenerating) return;
    await runBriefGeneration(requestText, []);
  }

  async function handleSubmitAnswers() {
    if (!brief || isGenerating) return;

    const answeredItems = brief.clientQuestions
      .filter((q) => (q.answer || "").trim().length > 0)
      .map((q) => ({
        question: q.question.trim(),
        answer: (q.answer || "").trim(),
        linkedTo: q.linkedTo,
      }));

    if (answeredItems.length === 0) return;

    const existingRounds = brief.clarificationRounds || [];
    const nextRound: ClarificationRound = {
      round: existingRounds.length + 1,
      answeredAt: new Date().toISOString(),
      items: answeredItems,
    };

    const source = brief.originalRequest || requestText;
    await runBriefGeneration(source, [...existingRounds, nextRound]);
  }

  function handleClearAll() {
    setRequestText("");
    setBrief(null);
    setActiveQuote(null);
    setErrorMessage(null);
    setViewMode("edit");
  }

  function handleHighlightQuote(quote: string) {
    setActiveQuote(quote);
    setViewMode("quoted");
  }

  async function handleCopyFullBrief() {
    if (!brief) return;
    const md = briefToMarkdown(brief);
    await navigator.clipboard.writeText(md);
    setBriefCopied(true);
    window.setTimeout(() => setBriefCopied(false), 2000);
  }

  async function handleCopyQuestions() {
    if (!brief) return;
    const text = questionsToEmailText(brief);
    await navigator.clipboard.writeText(text);
    setQuestionsCopied(true);
    window.setTimeout(() => setQuestionsCopied(false), 2000);
  }

  function handleDownloadMarkdown() {
    if (!brief) return;
    const md = briefToMarkdown(brief);
    const slug = (brief.projectTitle || "project-brief")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slug || "project-brief"}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#171614]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#E5E0D8] bg-[#F6F4EF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-baseline gap-3">
            <h1 className="font-serif text-3xl tracking-tight text-[#171614]">
              BriefReady
            </h1>
            <span className="hidden text-xs text-[#5A564F] sm:inline">
              Goldfish + Elephant Project Brief Studio
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {apiHealth.checked && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  apiHealth.configured
                    ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]"
                    : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                }`}
                title={
                  apiHealth.configured
                    ? `Connected via .env.local (${apiHealth.model})`
                    : "Add GEMINI_API_KEY to .env.local and restart the dev server"
                }
              >
                <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                {apiHealth.configured ? "Gemini Ready" : "API Key Needed"}
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowElephantMemory((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                showElephantMemory
                  ? "border-[#3730A3] bg-[#3730A3] text-white"
                  : "border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3] hover:bg-[#E0E7FF]"
              }`}
            >
              <BookmarkCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="tabular-nums">
                Elephant Memory ({preferences.customRules.length})
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyFullBrief}
              disabled={!brief}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#171614] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F5] transition-colors hover:bg-[#2C2A27] disabled:cursor-not-allowed disabled:bg-[#C2BBB0]"
            >
              {briefCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  Copied Brief
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Copy Brief
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              disabled={!brief}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D1C5] bg-white px-3 py-1.5 text-xs font-semibold text-[#171614] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40"
              title="Download edited brief as Markdown (.md)"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              .md
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] space-y-5 px-4 py-6 sm:px-6">
        {/* Missing API key setup guidance */}
        {apiHealth.checked && !apiHealth.configured && (
          <div
            role="status"
            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs text-[#78350F]"
          >
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <div>
                <p className="font-semibold text-[#78350F]">
                  One quick setup step: add your Google AI Studio key
                </p>
                <p className="mt-0.5 leading-relaxed">
                  Open{" "}
                  <code className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-[11px] font-medium">
                    briefready/.env.local
                  </code>
                  , paste your key after{" "}
                  <code className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-[11px] font-medium">
                    GEMINI_API_KEY=
                  </code>
                  , and restart{" "}
                  <code className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-[11px] font-medium">
                    npm run dev
                  </code>
                  .
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Elephant Memory Panel */}
        {showElephantMemory && (
          <ElephantMemoryPanel
            preferences={preferences}
            onChange={setPreferences}
            onClose={() => setShowElephantMemory(false)}
          />
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] px-4 py-3 text-xs text-[#9F1239]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-semibold">Could not generate brief</p>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Two-Pane Workspace */}
        <div className="grid items-start gap-6 lg:grid-cols-[440px_1fr]">
          <div className="lg:sticky lg:top-20">
            <OriginalRequestPanel
              requestText={requestText}
              onChangeRequest={setRequestText}
              quotedOriginal={brief ? brief.originalRequest : null}
              activeQuote={activeQuote}
              onClearActiveQuote={() => setActiveQuote(null)}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              isGenerating={isGenerating}
              generationStage={generationStage}
              onGenerate={handleGenerate}
              onClearAll={handleClearAll}
            />
          </div>

          <EditableBriefCanvas
            brief={brief}
            onChangeBrief={setBrief}
            onHighlightQuote={handleHighlightQuote}
            onCopyQuestions={handleCopyQuestions}
            questionsCopied={questionsCopied}
            onSubmitAnswers={handleSubmitAnswers}
            isGenerating={isGenerating}
            generationStage={generationStage}
          />
        </div>
      </main>
    </div>
  );
}
