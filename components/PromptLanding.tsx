"use client";

import { ArrowRight } from "lucide-react";
import { SAMPLE_REQUESTS } from "@/lib/samples";

interface PromptLandingProps {
  requestText: string;
  onChangeRequest: (value: string) => void;
  onGenerate: () => void;
  resumeDraftTitle: string | null;
  onResumeDraft: () => void;
}

export function PromptLanding({
  requestText,
  onChangeRequest,
  onGenerate,
  resumeDraftTitle,
  onResumeDraft,
}: PromptLandingProps) {
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && requestText.trim()) {
      e.preventDefault();
      onGenerate();
    }
  }

  return (
    <div className="animate-page-arrive mx-auto flex min-h-[calc(100vh-84px)] max-w-[700px] flex-col justify-center px-4 pb-16 pt-8 sm:px-6">
      <div className="text-center">
        <h2 className="font-serif text-4xl tracking-tight text-[#171614] sm:text-5xl">
          Turn a messy request into a clear brief.
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#5A564F]">
          Paste any client message or idea below. Gemini separates what is
          confirmed from what is unclear or missing—ready to edit and share.
        </p>
      </div>

      {/* Single Minimalist Prompt Box */}
      <div className="mt-8 rounded-2xl border border-[#DFD9CE] bg-white p-3 shadow-[0_8px_30px_rgba(23,22,20,0.05)] transition-shadow focus-within:border-[#B8B0A2] focus-within:shadow-[0_12px_36px_rgba(23,22,20,0.08)]">
        <textarea
          value={requestText}
          onChange={(e) => onChangeRequest(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={7}
          autoFocus
          aria-label="Paste your project request"
          placeholder="Paste a client email, Slack thread, WhatsApp message, or rough project idea..."
          className="w-full resize-none rounded-xl bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-[#171614] placeholder:text-[#9A948A] focus:outline-none"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1EDE5] px-2 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-[#8B857C]">
              Try:
            </span>
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onChangeRequest(sample.text)}
                title={sample.context}
                className="rounded-full border border-[#E7E2D9] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#5A564F] transition-colors hover:border-[#C9C1B4] hover:text-[#171614]"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onGenerate}
            disabled={!requestText.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F5] shadow-[0_1px_2px_rgba(23,22,20,0.18)] transition-colors hover:bg-[#2C2A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171614] disabled:cursor-not-allowed disabled:bg-[#C9C2B8]"
          >
            <span>Generate Brief</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-[#7D776E]">
        <span>Press Ctrl + Enter to submit</span>
        {resumeDraftTitle && (
          <button
            type="button"
            onClick={onResumeDraft}
            className="font-medium text-[#3730A3] underline decoration-[#C7D2FE] underline-offset-4 transition-colors hover:text-[#171614]"
          >
            Resume last brief: {resumeDraftTitle}
          </button>
        )}
      </div>
    </div>
  );
}
