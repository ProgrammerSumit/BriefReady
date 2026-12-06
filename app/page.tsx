"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  KeyRound,
} from "lucide-react";
import { BriefLoadingScreen } from "@/components/BriefLoadingScreen";
import { EditableBriefCanvas } from "@/components/EditableBriefCanvas";
import { ElephantMemoryPanel } from "@/components/ElephantMemoryPanel";
import { PromptLanding } from "@/components/PromptLanding";
import { briefToMarkdown, questionsToEmailText } from "@/lib/brief-utils";
import { DEFAULT_ELEPHANT_PREFERENCES } from "@/lib/samples";
import type {
  BriefDocument,
  ClarificationRound,
  ElephantPreferences,
} from "@/types/brief";

const PREFS_STORAGE_KEY = "briefready.elephant.v1";
const DRAFT_STORAGE_KEY = "briefready.draft.v1";

type PageStage = "compose" | "loading" | "brief";

export default function BriefReadyPage() {
  const [stage, setStage] = useState<PageStage>("compose");
  const [requestText, setRequestText] = useState("");
  const [brief, setBrief] = useState<BriefDocument | null>(null);
  const [savedDraft, setSavedDraft] = useState<BriefDocument | null>(null);
  const [preferences, setPreferences] = useState<ElephantPreferences>(
    DEFAULT_ELEPHANT_PREFERENCES
  );
  const [showElephantMemory, setShowElephantMemory] = useState(false);

  const [generationStage, setGenerationStage] = useState<"goldfish" | "elephant">(
    "goldfish"
  );
  const [isRefining, setIsRefining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [apiHealth, setApiHealth] = useState<{
    checked: boolean;
    configured: boolean;
    model: string;
  }>({ checked: false, configured: false, model: "gemini-4-hydrogen" });

  const [briefCopied, setBriefCopied] = useState(false);
  const [questionsCopied, setQuestionsCopied] = useState(false);

  function navigateStage(next: PageStage, updateHistory = true) {
    const apply = () => {
      setStage(next);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "instant" });
        if (updateHistory) {
          const targetHash = next === "brief" ? "#brief" : "#";
          if (window.location.hash !== targetHash) {
            window.history.pushState({ stage: next }, "", targetHash);
          }
        }
      }
    };

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (
      typeof docWithVT.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      docWithVT.startViewTransition(apply);
    } else {
      apply();
    }
  }

  // Restore Elephant Memory & offer previous draft without crowding landing page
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

      const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (rawDraft) {
        const parsedBrief = JSON.parse(rawDraft) as BriefDocument;
        if (parsedBrief?.originalRequest) {
          const normalized: BriefDocument = {
            ...parsedBrief,
            clarificationRounds: Array.isArray(parsedBrief.clarificationRounds)
              ? parsedBrief.clarificationRounds
              : [],
            agentNotes: {
              ...parsedBrief.agentNotes,
              round: parsedBrief.agentNotes?.round || 1,
            },
          };
          setSavedDraft(normalized);
          if (window.location.hash === "#brief") {
            setBrief(normalized);
            setRequestText(normalized.originalRequest);
            setStage("brief");
          }
        }
      }
    } catch {
      // Ignore corrupted local storage
    }
  }, []);

  // Support browser Back/Forward between prompt and brief pages
  useEffect(() => {
    function handlePopState() {
      if (window.location.hash === "#brief" && (brief || savedDraft)) {
        if (!brief && savedDraft) {
          setBrief(savedDraft);
          setRequestText(savedDraft.originalRequest);
        }
        setStage("brief");
      } else {
        setStage("compose");
      }
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [brief, savedDraft]);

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
        setSavedDraft(brief);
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
            model: data.model || "gemini-4-hydrogen",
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
    clarificationRounds: ClarificationRound[],
    refining: boolean
  ) {
    setErrorMessage(null);
    setShowElephantMemory(false);
    setIsRefining(refining);
    setGenerationStage("goldfish");
    navigateStage("loading", false);

    const stageTimer = window.setTimeout(() => {
      setGenerationStage("elephant");
    }, 2200);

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
      setSavedDraft(payload.brief);
      navigateStage("brief");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unexpected error generating brief."
      );
      navigateStage(refining && brief ? "brief" : "compose", false);
    } finally {
      window.clearTimeout(stageTimer);
      setIsRefining(false);
    }
  }

  async function handleGenerate() {
    if (!requestText.trim() || stage === "loading") return;
    await runBriefGeneration(requestText, [], false);
  }

  async function handleSubmitAnswers() {
    if (!brief || stage === "loading") return;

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
    await runBriefGeneration(source, [...existingRounds, nextRound], true);
  }

  function handleBackToPrompt() {
    setErrorMessage(null);
    navigateStage("compose");
  }

  function handleResumeDraft() {
    if (!savedDraft) return;
    setBrief(savedDraft);
    setRequestText(savedDraft.originalRequest);
    setErrorMessage(null);
    navigateStage("brief");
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
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E5E0D8]/80 bg-[#F6F4EF]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            {stage === "brief" && (
              <button
                type="button"
                onClick={handleBackToPrompt}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D3A35] transition-colors hover:border-[#171614] hover:text-[#171614]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                New Request
              </button>
            )}
            <h1 className="font-serif text-2xl tracking-tight text-[#171614] sm:text-3xl">
              BriefReady
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {apiHealth.checked && !apiHealth.configured && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-medium text-[#92400E]">
                <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                API Key Needed
              </span>
            )}

            {stage !== "loading" && (
              <button
                type="button"
                onClick={() => setShowElephantMemory((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  showElephantMemory
                    ? "border-[#3730A3] bg-[#3730A3] text-white"
                    : "border-[#E0E7FF] bg-white text-[#3730A3] hover:bg-[#EEF2FF]"
                }`}
              >
                <BookmarkCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="tabular-nums">
                  Elephant Memory ({preferences.customRules.length})
                </span>
              </button>
            )}

            {stage === "brief" && brief && (
              <>
                <button
                  type="button"
                  onClick={handleCopyFullBrief}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#171614] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F5] transition-colors hover:bg-[#2C2A27]"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D1C5] bg-white px-3 py-1.5 text-xs font-semibold text-[#171614] transition-colors hover:bg-[#FAF9F6]"
                  title="Download edited brief as Markdown (.md)"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  .md
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Optional Setup / Memory / Error Notices */}
      {(showElephantMemory ||
        errorMessage ||
        (apiHealth.checked && !apiHealth.configured)) && (
        <div className="mx-auto max-w-[840px] space-y-3 px-4 pt-5 sm:px-6">
          {apiHealth.checked && !apiHealth.configured && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs text-[#78350F]"
            >
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <div>
                <p className="font-semibold">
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
                  , and restart the server.
                </p>
              </div>
            </div>
          )}

          {showElephantMemory && (
            <ElephantMemoryPanel
              preferences={preferences}
              onChange={setPreferences}
              onClose={() => setShowElephantMemory(false)}
            />
          )}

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
        </div>
      )}

      {/* Stage-based View */}
      <main>
        {stage === "compose" && (
          <PromptLanding
            requestText={requestText}
            onChangeRequest={setRequestText}
            onGenerate={handleGenerate}
            resumeDraftTitle={savedDraft ? savedDraft.projectTitle : null}
            onResumeDraft={handleResumeDraft}
          />
        )}

        {stage === "loading" && (
          <BriefLoadingScreen
            stage={generationStage}
            requestPreview={
              isRefining && brief ? brief.originalRequest : requestText
            }
            isRefining={isRefining}
          />
        )}

        {stage === "brief" && brief && (
          <EditableBriefCanvas
            brief={brief}
            onChangeBrief={setBrief}
            onCopyQuestions={handleCopyQuestions}
            questionsCopied={questionsCopied}
            onSubmitAnswers={handleSubmitAnswers}
            isGenerating={false}
          />
        )}
      </main>
    </div>
  );
}
