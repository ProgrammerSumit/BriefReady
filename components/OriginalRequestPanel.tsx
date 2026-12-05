"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  FileText,
  Quote,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { SAMPLE_REQUESTS } from "@/lib/samples";

interface OriginalRequestPanelProps {
  requestText: string;
  onChangeRequest: (value: string) => void;
  quotedOriginal: string | null;
  activeQuote: string | null;
  onClearActiveQuote: () => void;
  viewMode: "edit" | "quoted";
  onChangeViewMode: (mode: "edit" | "quoted") => void;
  isGenerating: boolean;
  generationStage: "idle" | "goldfish" | "elephant";
  onGenerate: () => void;
  onClearAll: () => void;
}

export function OriginalRequestPanel({
  requestText,
  onChangeRequest,
  quotedOriginal,
  activeQuote,
  onClearActiveQuote,
  viewMode,
  onChangeViewMode,
  isGenerating,
  generationStage,
  onGenerate,
  onClearAll,
}: OriginalRequestPanelProps) {
  const highlightRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (activeQuote && viewMode === "quoted" && highlightRef.current) {
      highlightRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeQuote, viewMode]);

  const highlightedParts = useMemo(() => {
    const source = quotedOriginal ?? requestText;
    if (!activeQuote || !activeQuote.trim()) {
      return [{ text: source, match: false }];
    }

    const needle = activeQuote.trim();
    const idx = source.toLowerCase().indexOf(needle.toLowerCase());
    if (idx === -1) {
      return [{ text: source, match: false }];
    }

    const before = source.slice(0, idx);
    const matched = source.slice(idx, idx + needle.length);
    const after = source.slice(idx + needle.length);

    return [
      ...(before ? [{ text: before, match: false }] : []),
      { text: matched, match: true },
      ...(after ? [{ text: after, match: false }] : []),
    ];
  }, [quotedOriginal, requestText, activeQuote]);

  return (
    <section
      aria-label="Original project request"
      className="flex flex-col rounded-xl border border-[#E5E0D8] bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#5A564F]" strokeWidth={1.75} />
          <h2 className="text-sm font-semibold tracking-tight text-[#171614]">
            Project Request
          </h2>
          <span className="tabular-nums text-xs text-[#7D776E]">
            {requestText.trim().length.toLocaleString()} chars
          </span>
        </div>

        <div className="flex items-center gap-2">
          {quotedOriginal !== null && (
            <div
              role="tablist"
              aria-label="Request view mode"
              className="inline-flex rounded-lg border border-[#E5E0D8] bg-[#F6F4EF] p-0.5 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "edit"}
                onClick={() => onChangeViewMode("edit")}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  viewMode === "edit"
                    ? "bg-white text-[#171614] shadow-[0_1px_1px_rgba(0,0,0,0.06)]"
                    : "text-[#5A564F] hover:text-[#171614]"
                }`}
              >
                Edit Request
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "quoted"}
                onClick={() => onChangeViewMode("quoted")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                  viewMode === "quoted"
                    ? "bg-white text-[#171614] shadow-[0_1px_1px_rgba(0,0,0,0.06)]"
                    : "text-[#5A564F] hover:text-[#171614]"
                }`}
              >
                <Quote className="h-3 w-3" strokeWidth={1.75} />
                Quoted Source
              </button>
            </div>
          )}

          {requestText.trim().length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              disabled={isGenerating}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#5A564F] transition-colors hover:bg-[#F6F4EF] hover:text-[#171614] disabled:opacity-40"
              title="Clear request"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Sample request quick-loaders */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#EFECE6] bg-[#FAF9F6] px-5 py-2.5">
        <span className="mr-1 text-xs font-medium text-[#7D776E]">
          Try sample:
        </span>
        {SAMPLE_REQUESTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={isGenerating}
            onClick={() => {
              onChangeRequest(sample.text);
              onChangeViewMode("edit");
            }}
            className="rounded-md border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#3D3A35] transition-colors hover:border-[#C9C1B4] hover:bg-[#F6F4EF] disabled:opacity-50"
            title={sample.context}
          >
            {sample.label}
          </button>
        ))}
      </div>

      {/* Main body: textarea OR highlighted quoted original */}
      <div className="flex-1 p-5">
        {viewMode === "edit" ? (
          <textarea
            value={requestText}
            onChange={(e) => onChangeRequest(e.target.value)}
            placeholder="Paste a client email, Slack thread, WhatsApp message, or messy project request here..."
            rows={13}
            aria-label="Paste project request"
            className="w-full resize-y rounded-lg border border-[#E5E0D8] bg-[#FCFBF9] p-4 text-sm leading-relaxed text-[#171614] placeholder:text-[#9A948A] focus:border-[#171614] focus:bg-white focus:outline-none"
          />
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[#5A564F]">
                Exact verbatim text analyzed for this draft brief. Click any
                quote in the brief to highlight it here.
              </p>
              {activeQuote && (
                <button
                  type="button"
                  onClick={onClearActiveQuote}
                  className="shrink-0 text-xs font-medium text-[#92400E] underline underline-offset-4 hover:text-[#171614]"
                >
                  Clear highlight
                </button>
              )}
            </div>
            <blockquote className="max-h-[380px] overflow-y-auto rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] p-4 font-mono text-[13px] leading-relaxed text-[#2C2A27] whitespace-pre-wrap">
              {highlightedParts.map((part, index) =>
                part.match ? (
                  <span
                    key={index}
                    ref={highlightRef}
                    className="rounded bg-[#FDE68A] px-1 py-0.5 text-[#171614] ring-1 ring-[#F59E0B]/40"
                  >
                    {part.text}
                  </span>
                ) : (
                  <span key={index}>{part.text}</span>
                )
              )}
            </blockquote>
          </div>
        )}
      </div>

      {/* Generate bar */}
      <div className="flex flex-col gap-3 border-t border-[#EFECE6] bg-[#FAF9F6] px-5 py-4 rounded-b-xl">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating || !requestText.trim()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#171614] px-4 py-2.5 text-sm font-semibold text-[#FAF8F5] shadow-[0_1px_2px_rgba(23,22,20,0.16)] transition-colors hover:bg-[#2C2A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171614] disabled:cursor-not-allowed disabled:bg-[#B8B1A6]"
        >
          {isGenerating ? (
            <>
              <Sparkles className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              <span>
                {generationStage === "elephant"
                  ? "Elephant structuring brief with your preferences..."
                  : "Goldfish auditing unclear wording & missing decisions..."}
              </span>
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" strokeWidth={1.75} />
              <span>
                {quotedOriginal ? "Regenerate Draft Brief" : "Generate Draft Brief"}
              </span>
            </>
          )}
        </button>

        <div className="flex items-center justify-between text-[11px] text-[#6E6961]">
          <span>
            <strong className="font-semibold text-[#0F766E]">Goldfish</strong>{" "}
            finds gaps with zero assumptions
          </span>
          <span>
            <strong className="font-semibold text-[#3730A3]">Elephant</strong>{" "}
            remembers your brief rules
          </span>
        </div>
      </div>
    </section>
  );
}
