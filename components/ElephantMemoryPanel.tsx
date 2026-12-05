"use client";

import { useState } from "react";
import { BookmarkCheck, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { DEFAULT_ELEPHANT_PREFERENCES } from "@/lib/samples";
import type {
  BriefTone,
  ElephantPreferences,
  RoleStyle,
  StrictnessMode,
} from "@/types/brief";

interface ElephantMemoryPanelProps {
  preferences: ElephantPreferences;
  onChange: (next: ElephantPreferences) => void;
  onClose: () => void;
}

const ROLE_OPTIONS: Array<{ value: RoleStyle; label: string }> = [
  { value: "product-studio", label: "Product Studio" },
  { value: "freelance-dev", label: "Freelance Developer" },
  { value: "agency-lead", label: "Agency Lead" },
  { value: "student-builder", label: "Student Builder" },
];

const STRICTNESS_OPTIONS: Array<{ value: StrictnessMode; label: string }> = [
  { value: "strict", label: "Strict (Zero assumptions)" },
  { value: "balanced", label: "Balanced" },
];

const TONE_OPTIONS: Array<{ value: BriefTone; label: string }> = [
  { value: "client-friendly", label: "Client-friendly" },
  { value: "direct", label: "Direct & concise" },
  { value: "technical", label: "Technical" },
];

export function ElephantMemoryPanel({
  preferences,
  onChange,
  onClose,
}: ElephantMemoryPanelProps) {
  const [newRule, setNewRule] = useState("");

  function handleAddRule() {
    const trimmed = newRule.trim();
    if (!trimmed) return;
    if (preferences.customRules.includes(trimmed)) {
      setNewRule("");
      return;
    }
    onChange({
      ...preferences,
      customRules: [...preferences.customRules, trimmed],
    });
    setNewRule("");
  }

  function handleRemoveRule(index: number) {
    onChange({
      ...preferences,
      customRules: preferences.customRules.filter((_, i) => i !== index),
    });
  }

  return (
    <section
      aria-label="Elephant memory preferences"
      className="rounded-xl border border-[#C7D2FE] bg-[#F8FAFF] p-5 shadow-[0_4px_16px_rgba(55,48,163,0.06)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E0E7FF] pb-4">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 rounded-lg bg-[#EEF2FF] p-2 text-[#3730A3]">
            <BookmarkCheck className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#171614]">
              Elephant Memory — Standing Brief Rules
            </h2>
            <p className="mt-0.5 text-xs text-[#5A564F]">
              Saved locally in your browser. Elephant remembers these
              preferences every time Goldfish audits a new request.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_ELEPHANT_PREFERENCES)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E0E7FF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3730A3] transition-colors hover:bg-[#EEF2FF]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reset defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Elephant Memory"
            className="rounded-lg p-1.5 text-[#5A564F] transition-colors hover:bg-white hover:text-[#171614]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-[#3D3A35]">
            Your Role Perspective
          </label>
          <select
            value={preferences.roleStyle}
            onChange={(e) =>
              onChange({
                ...preferences,
                roleStyle: e.target.value as RoleStyle,
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#D4D8E8] bg-white px-3 py-2 text-xs font-medium text-[#171614] focus:border-[#3730A3] focus:outline-none"
          >
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3D3A35]">
            Goldfish Audit Strictness
          </label>
          <select
            value={preferences.strictness}
            onChange={(e) =>
              onChange({
                ...preferences,
                strictness: e.target.value as StrictnessMode,
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#D4D8E8] bg-white px-3 py-2 text-xs font-medium text-[#171614] focus:border-[#3730A3] focus:outline-none"
          >
            {STRICTNESS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3D3A35]">
            Client Question Tone
          </label>
          <select
            value={preferences.briefTone}
            onChange={(e) =>
              onChange({
                ...preferences,
                briefTone: e.target.value as BriefTone,
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#D4D8E8] bg-white px-3 py-2 text-xs font-medium text-[#171614] focus:border-[#3730A3] focus:outline-none"
          >
            {TONE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label className="block text-xs font-medium text-[#3D3A35]">
          Remembered Standing Rules ({preferences.customRules.length})
        </label>

        <ul className="mt-2 space-y-2">
          {preferences.customRules.map((rule, index) => (
            <li
              key={`${rule}-${index}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#E0E7FF] bg-white px-3 py-2 text-xs text-[#2C2A27]"
            >
              <span>{rule}</span>
              <button
                type="button"
                onClick={() => handleRemoveRule(index)}
                aria-label={`Remove rule ${index + 1}`}
                className="shrink-0 rounded p-1 text-[#7D776E] transition-colors hover:bg-[#FFF1F2] hover:text-[#9F1239]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={newRule}
            onChange={(e) => setNewRule(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddRule();
              }
            }}
            placeholder="Add a rule Elephant should remember (e.g., Always ask about SEO & analytics)..."
            className="flex-1 rounded-lg border border-[#D4D8E8] bg-white px-3 py-2 text-xs text-[#171614] placeholder:text-[#9A948A] focus:border-[#3730A3] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddRule}
            disabled={!newRule.trim()}
            className="inline-flex items-center gap-1 rounded-lg bg-[#3730A3] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Remember Rule
          </button>
        </div>
      </div>
    </section>
  );
}
