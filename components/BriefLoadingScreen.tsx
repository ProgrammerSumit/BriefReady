"use client";

import { CheckCircle2, Sparkles } from "lucide-react";

interface BriefLoadingScreenProps {
  stage: "goldfish" | "elephant";
  requestPreview: string;
  isRefining: boolean;
}

export function BriefLoadingScreen({
  stage,
  requestPreview,
  isRefining,
}: BriefLoadingScreenProps) {
  const excerpt =
    requestPreview.trim().length > 220
      ? `${requestPreview.trim().slice(0, 220)}…`
      : requestPreview.trim();

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-page-arrive mx-auto flex min-h-[calc(100vh-84px)] max-w-[540px] flex-col justify-center px-4 pb-16 pt-8 sm:px-6"
    >
      <div className="rounded-2xl border border-[#E5E0D8] bg-white p-8 shadow-[0_6px_24px_rgba(23,22,20,0.04)]">
        <div className="flex items-center gap-2.5 text-xs font-medium text-[#5A564F]">
          <Sparkles className="h-4 w-4 animate-spin text-[#171614]" strokeWidth={1.75} />
          <span>
            {isRefining
              ? "Refining brief with your answers…"
              : "Drafting your project brief…"}
          </span>
        </div>

        <h2 className="mt-3 font-serif text-3xl tracking-tight text-[#171614]">
          {stage === "goldfish"
            ? "Auditing request with zero assumptions"
            : "Applying Elephant Memory & structuring brief"}
        </h2>

        {/* Calm indeterminate progress bar */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
          <div className="animate-loading-glide h-full w-2/5 rounded-full bg-[#171614]" />
        </div>

        <div className="mt-6 space-y-3">
          <div
            className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
              stage === "goldfish"
                ? "border-[#99F6E4] bg-[#F0FDFA]"
                : "border-[#E5E0D8] bg-[#FAF9F6]"
            }`}
          >
            <CheckCircle2
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                stage === "elephant" ? "text-[#0F766E]" : "text-[#0F766E]/60"
              }`}
              strokeWidth={1.75}
            />
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                1. Goldfish Audit
              </p>
              <p className="mt-0.5 text-xs text-[#5A564F]">
                Separating confirmed requirements and exact quotes from unclear
                wording and missing decisions.
              </p>
            </div>
          </div>

          <div
            className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
              stage === "elephant"
                ? "border-[#C7D2FE] bg-[#EEF2FF]"
                : "border-[#EFECE6] bg-[#FCFBF9] opacity-65"
            }`}
          >
            <Sparkles
              className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]"
              strokeWidth={1.75}
            />
            <div>
              <p className="text-xs font-semibold text-[#3730A3]">
                2. Elephant Synthesizer
              </p>
              <p className="mt-0.5 text-xs text-[#5A564F]">
                Building your editable deliverables checklist and prioritized
                client questions using your saved rules.
              </p>
            </div>
          </div>
        </div>

        {excerpt && (
          <blockquote className="mt-6 border-t border-[#EFECE6] pt-4 font-mono text-[11px] leading-relaxed text-[#7D776E]">
            &ldquo;{excerpt}&rdquo;
          </blockquote>
        )}
      </div>
    </div>
  );
}
