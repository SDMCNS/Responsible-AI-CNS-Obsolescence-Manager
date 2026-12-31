import { useState } from "react";
import { Loader2, Play, ShieldAlert, Sparkles, Trash2 } from "lucide-react";
import type { AiMode, AiObservation, CnsAsset } from "../types/cns";
import { HelpTip } from "./shared/HelpTip";

interface AiAssistantDrawerProps {
  assets: CnsAsset[];
  observations: AiObservation[];
  busy: boolean;
  lastError: string | null;
  onRunChallenge: (mode: AiMode, targetAssetId: string | null) => Promise<void>;
  onUpdateDisposition: (
    id: string,
    disposition: string,
    rationale: string,
  ) => Promise<void>;
  onDeleteObservation: (id: string) => Promise<void>;
  onClearObservations: () => Promise<void>;
}

const AI_MODES: Array<{ value: AiMode; label: string }> = [
  { value: "evidence_challenge", label: "A. Evidence Challenge" },
  { value: "lifecycle_challenge", label: "B. Lifecycle Challenge" },
  { value: "safety_operational_challenge", label: "C. Safety & Operational Challenge" },
  { value: "regulatory_da_challenge", label: "D. Regulatory & Design Authority" },
  { value: "mitigation_challenge", label: "E. Mitigation Strategy Challenge" },
  { value: "hostile_fair_review", label: "F. Hostile but Fair Review" },
];

const DISPOSITIONS = [
  "Addressed",
  "Dismissed",
  "Deferred",
  "Requires further evidence",
  "Not applicable",
];

export function AiAssistantDrawer({
  assets,
  observations,
  busy,
  lastError,
  onRunChallenge,
  onUpdateDisposition,
  onDeleteObservation,
  onClearObservations,
}: AiAssistantDrawerProps) {
  const [mode, setMode] = useState<AiMode>("evidence_challenge");
  const [targetAssetId, setTargetAssetId] = useState<string>("");
  const [rationales, setRationales] = useState<Record<string, string>>({});
  const [selectedDisp, setSelectedDisp] = useState<Record<string, string>>({});

  const openCount = observations.filter((o) => o.disposition === "Open").length;

  return (
    <aside className="w-[380px] shrink-0 h-full bg-stone-50 border-l border-stone-200 flex flex-col">
      <div className="p-3 border-b border-stone-200 bg-white space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
            Review Assistant
            <HelpTip
              align="left"
              text="Run targeted checks on your evidence, lifecycle dependencies, safety/ops, or regulatory questions to surface blind spots and next steps."
            />
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
            <Sparkles className="w-3 h-3" /> Analytical Support
          </span>
        </div>

        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as AiMode)}
          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800"
        >
          {AI_MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          value={targetAssetId}
          onChange={(e) => setTargetAssetId(e.target.value)}
          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-700"
        >
          <option value="">Scope: Entire CNS Portfolio</option>
          {assets.map((a) => (
            <option key={a.id} value={a.id}>
              Asset: {a.code} — {a.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={busy}
          onClick={() => onRunChallenge(mode, targetAssetId || null)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 disabled:opacity-40"
        >
          {busy ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Running Challenge…
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" /> Run Analysis Check
            </>
          )}
        </button>

        {lastError && (
          <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
            {lastError}
          </div>
        )}
      </div>

      <div className="px-3 py-2 border-b border-stone-200 bg-white text-[11px] font-semibold text-stone-700 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
          Observations ({openCount} open / {observations.length} total)
        </span>
        {observations.length > 0 && (
          <button
            type="button"
            onClick={onClearObservations}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-stone-200 bg-stone-50 text-[10px] font-medium text-stone-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
            title="Clear all AI observations"
          >
            <Trash2 className="w-3 h-3" /> Clear All
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {observations.length === 0 ? (
          <div className="p-4 rounded-lg border border-dashed border-stone-300 bg-white text-center text-xs text-stone-500">
            Select a check above whenever you want help spotting evidence gaps, shared
            dependencies, or unanswered regulatory questions.
          </div>
        ) : (
          observations.map((o) => {
            const rat = rationales[o.id] ?? o.dispositionRationale;
            const dispChoice = selectedDisp[o.id] ?? "Addressed";
            return (
              <div
                key={o.id}
                className={`p-3 rounded-lg border text-xs space-y-2 ${
                  o.disposition === "Open"
                    ? "bg-white border-stone-200"
                    : "bg-stone-100/80 border-stone-200 opacity-85"
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-semibold">
                    {o.mode.replace(/_/g, " ")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-stone-400">{o.modelUsed}</span>
                    <button
                      type="button"
                      onClick={() => onDeleteObservation(o.id)}
                      className="p-0.5 text-stone-400 hover:text-rose-600"
                      title="Delete this observation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1 text-[11px]">
                  <p className="font-semibold text-stone-900">1. {o.observation}</p>
                  {o.whyItMatters && (
                    <p className="text-stone-700">
                      <strong>2. Why it matters:</strong> {o.whyItMatters}
                    </p>
                  )}
                  <p className="text-stone-600">
                    <strong>3. Source/Record:</strong> {o.relevantRecord}
                  </p>
                  {o.unknownGap && (
                    <p className="text-stone-600">
                      <strong>4. Unknown:</strong> {o.unknownGap}
                    </p>
                  )}
                  <p className="text-amber-950 bg-amber-50/70 p-2 rounded border border-amber-200">
                    <strong>5. Question:</strong> {o.question}
                  </p>
                  {o.suggestedInvestigation && (
                    <p className="text-stone-600">
                      <strong>6. Suggested investigation:</strong> {o.suggestedInvestigation}
                    </p>
                  )}
                  {o.potentialImpact && (
                    <p className="text-rose-900">
                      <strong>7. Potential impact:</strong> {o.potentialImpact}
                    </p>
                  )}
                </div>

                {o.disposition === "Open" ? (
                  <div className="pt-2 border-t border-stone-100 space-y-1.5">
                    <input
                      type="text"
                      value={rat}
                      onChange={(e) => setRationales({ ...rationales, [o.id]: e.target.value })}
                      placeholder="Required disposition rationale..."
                      className="w-full px-2 py-1 rounded border border-stone-300 text-[11px]"
                    />
                    <div className="flex gap-1.5">
                      <select
                        value={dispChoice}
                        onChange={(e) =>
                          setSelectedDisp({ ...selectedDisp, [o.id]: e.target.value })
                        }
                        className="flex-1 px-2 py-1 rounded border border-stone-300 bg-white text-[11px]"
                      >
                        {DISPOSITIONS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!rat.trim()}
                        onClick={() => onUpdateDisposition(o.id, dispChoice, rat.trim())}
                        className="px-2.5 py-1 rounded bg-stone-900 text-white text-[11px] font-medium hover:bg-stone-800 disabled:opacity-40"
                      >
                        Record
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-1.5 border-t border-stone-200 text-[11px] text-stone-700">
                    <strong>Disposition:</strong> {o.disposition} — "{o.dispositionRationale}"
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
