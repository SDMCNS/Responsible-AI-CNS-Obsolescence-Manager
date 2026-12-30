import { useState } from "react";
import { ClipboardList, GitBranchPlus, Lock, Save } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import {
  EXPOSURE_LEVELS,
  INTERVENTION_HORIZONS,
  LIFECYCLE_STATUSES,
  computeAssessmentCompleteness,
  computeRiskPrioritisationIndex,
} from "../data/frameworksAndRegs";
import type {
  CnsAsset,
  EquipmentType,
  ObsolescenceAssessment,
  ScoringConfig,
} from "../types/cns";
import { HelpTip } from "./shared/HelpTip";

interface AssessmentsViewProps {
  equipmentTypes: EquipmentType[];
  assets: CnsAsset[];
  assessments: ObsolescenceAssessment[];
  scoringConfig: ScoringConfig;
  onUpsertAssessment: (item: ObsolescenceAssessment) => Promise<void>;
  onCreateNewVersion: (assessmentId: string) => Promise<void>;
}

export function AssessmentsView({
  equipmentTypes,
  assets,
  assessments,
  scoringConfig,
  onUpsertAssessment,
  onCreateNewVersion,
}: AssessmentsViewProps) {
  const [selectedEqId, setSelectedEqId] = useState<string>(equipmentTypes[0]?.id ?? "");
  const [selectedVersionId, setSelectedVersionId] = useState<string>("");
  const currentEqId = selectedEqId || equipmentTypes[0]?.id || "";
  const currentEq = equipmentTypes.find((e) => e.id === currentEqId);
  const deployedInstances = assets.filter((a) => a.equipmentTypeId === currentEqId);

  const eqVersions = assessments
    .filter((a) => a.equipmentTypeId === currentEqId || a.assetId === currentEqId)
    .sort((a, b) => b.version - a.version);

  const existing =
    eqVersions.find((a) => a.id === selectedVersionId) ?? eqVersions[0];

  const [draft, setDraft] = useState<ObsolescenceAssessment | null>(null);
  const active: ObsolescenceAssessment =
    draft &&
    (draft.equipmentTypeId === currentEqId || draft.assetId === currentEqId) &&
    (!existing || draft.id === existing.id)
      ? draft
      : existing ?? {
          id: uuidv4(),
          assetId: currentEqId,
          equipmentTypeId: currentEqId || null,
          version: 1,
          lifecycleStatus: currentEq?.lifecycleStatus || LIFECYCLE_STATUSES[0],
          exposureLevel: "Not yet determined",
          interventionHorizon: "Planned",
          cScore: 3,
          eScore: 3,
          tScore: 2,
          mScore: 2,
          rIndex: 36,
          manufacturerNotes: "",
          maintainabilityNotes: "",
          operationalNotes: "",
          safetyNotes: "",
          securityNotes: "",
          regulatoryNotes: "",
          economicNotes: "",
          assessor: "CNS Engineer",
          approvalState: "Draft",
          contentHash: null,
          updatedAt: new Date().toISOString(),
        };

  const isLocked =
    active.approvalState === "Approved" || active.approvalState === "Superseded";

  const rIndex = computeRiskPrioritisationIndex(
    active.cScore,
    active.eScore,
    active.tScore,
    active.mScore,
    scoringConfig,
  );
  const completeness = computeAssessmentCompleteness(active);

  const saveAssessment = async () => {
    if (!currentEqId || isLocked) return;
    await onUpsertAssessment({
      ...active,
      assetId: currentEqId,
      equipmentTypeId: currentEqId,
      rIndex,
    });
    setDraft(null);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="bg-white border border-stone-200 rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-amber-600" />
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              Obsolescence Assessment Workbench (by Equipment Type)
            </h2>
            {currentEq && (
              <p className="text-[11px] text-stone-500">
                Applies across {deployedInstances.length} deployed instance
                {deployedInstances.length === 1 ? "" : "s"}
                {deployedInstances.length > 0
                  ? `: ${deployedInstances.slice(0, 6).map((d) => d.code).join(", ")}${deployedInstances.length > 6 ? "..." : ""}`
                  : ""}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={currentEqId}
            onChange={(e) => {
              setSelectedEqId(e.target.value);
              setSelectedVersionId("");
              setDraft(null);
            }}
            className="px-3 py-1.5 rounded-md border border-stone-300 bg-white text-xs font-medium"
          >
            {equipmentTypes.map((eq) => {
              const count = assets.filter((a) => a.equipmentTypeId === eq.id).length;
              return (
                <option key={eq.id} value={eq.id}>
                  {eq.code} — {eq.name} ({count} deployed)
                </option>
              );
            })}
          </select>

          {eqVersions.length > 0 && (
            <select
              value={existing?.id ?? ""}
              onChange={(e) => {
                setSelectedVersionId(e.target.value);
                setDraft(null);
              }}
              className="px-2.5 py-1.5 rounded-md border border-stone-300 bg-stone-50 text-xs font-semibold"
            >
              {eqVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.version} ({v.approvalState})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {!currentEqId ? (
        <div className="bg-white border border-dashed border-stone-300 rounded-xl p-8 text-center text-xs text-stone-500">
          Register an Equipment Type in CNS Portfolio first to conduct an obsolescence assessment.
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-5 text-xs">
          {isLocked && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-950">
                <Lock className="w-4 h-4 text-emerald-700" />
                <span>
                  <strong>v{active.version} ({active.approvalState})</strong> is immutable and
                  cannot be silently overwritten.
                </span>
              </div>
              {active.approvalState === "Approved" && (
                <button
                  type="button"
                  onClick={async () => {
                    await onCreateNewVersion(active.id);
                    setSelectedVersionId("");
                    setDraft(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800"
                >
                  <GitBranchPlus className="w-3.5 h-3.5" /> Create New Version (v{active.version + 1})
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="flex items-center gap-1 font-semibold text-stone-700 mb-1">
                1. Lifecycle Status
                <HelpTip text="Independent dimension: manufacturer/technical support status. Does not auto-derive exposure." />
              </label>
              <select
                disabled={isLocked}
                value={active.lifecycleStatus}
                onChange={(e) => setDraft({ ...active, lifecycleStatus: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white disabled:bg-stone-100"
              >
                {LIFECYCLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1 font-semibold text-stone-700 mb-1">
                2. Obsolescence Exposure
                <HelpTip text="Independent dimension: organisational exposure selected by authorised personnel." />
              </label>
              <select
                disabled={isLocked}
                value={active.exposureLevel}
                onChange={(e) => setDraft({ ...active, exposureLevel: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white disabled:bg-stone-100"
              >
                {EXPOSURE_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Intervention Horizon
              </label>
              <select
                disabled={isLocked}
                value={active.interventionHorizon}
                onChange={(e) => setDraft({ ...active, interventionHorizon: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white disabled:bg-stone-100"
              >
                {INTERVENTION_HORIZONS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 flex items-center justify-between flex-wrap gap-3">
            <div className="space-y-1">
              <div className="font-bold text-stone-900 flex items-center gap-1.5">
                Deterministic Prioritisation Index ({scoringConfig.formulaMode}): R = {rIndex}
                <HelpTip text="Configured in Admin & Audit. Not an approved SMS safety risk calculation." />
              </div>
              <div className="flex items-center gap-2">
                {(
                  [
                    ["C", "cScore"],
                    ["E", "eScore"],
                    ["T", "tScore"],
                    ["M", "mScore"],
                  ] as const
                ).map(([lbl, key]) => (
                  <label key={key} className="inline-flex items-center gap-1">
                    <span className="font-semibold">{lbl}:</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      min={1}
                      max={5}
                      value={active[key]}
                      onChange={(e) =>
                        setDraft({ ...active, [key]: Number(e.target.value) || 1 })
                      }
                      className="w-12 px-1.5 py-0.5 rounded border border-stone-300 bg-white disabled:bg-stone-100"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="text-right">
              <div className="font-semibold text-stone-800">
                Readiness Completeness: {completeness.percent}%
              </div>
              {completeness.missing.length > 0 && (
                <div className="text-[10px] text-amber-800">
                  Missing: {completeness.missing.slice(0, 2).join(", ")}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(
              [
                ["1. Manufacturer & Supplier", "manufacturerNotes"],
                ["2. Technical Maintainability", "maintainabilityNotes"],
                ["3. Operational Significance", "operationalNotes"],
                ["4. Safety Considerations", "safetyNotes"],
                ["5. Information Security", "securityNotes"],
                ["6. Regulatory & Design Authority", "regulatoryNotes"],
                ["7. Economic & Strategic", "economicNotes"],
              ] as const
            ).map(([label, key]) => (
              <div key={key}>
                <label className="block font-semibold text-stone-700 mb-1">{label}</label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={active[key]}
                  onChange={(e) => setDraft({ ...active, [key]: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border border-stone-300 disabled:bg-stone-100"
                />
              </div>
            ))}
          </div>

          {!isLocked && (
            <div className="flex items-center justify-between pt-2 border-t border-stone-200">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-stone-700">Approval State:</span>
                <select
                  value={active.approvalState}
                  onChange={(e) => setDraft({ ...active, approvalState: e.target.value })}
                  className="px-2.5 py-1 rounded border border-stone-300 bg-white"
                >
                  <option>Draft</option>
                  <option>Under Review</option>
                  <option>Approved</option>
                </select>
              </div>
              <button
                type="button"
                onClick={saveAssessment}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-stone-900 text-white font-medium hover:bg-stone-800"
              >
                <Save className="w-3.5 h-3.5" /> Save Assessment (v{active.version})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
