import { useMemo, useState } from "react";
import { Grid3X3, Info, X } from "lucide-react";
import { LIFECYCLE_STATUSES } from "../data/frameworksAndRegs";
import type {
  CnsAsset,
  ConsiderationItem,
  EquipmentType,
  NavSection,
  ObsolescenceAssessment,
} from "../types/cns";
import { HelpTip } from "./shared/HelpTip";

interface RiskHeatmapProps {
  equipmentTypes: EquipmentType[];
  assets: CnsAsset[];
  assessments: ObsolescenceAssessment[];
  considerations: ConsiderationItem[];
  onNavigate: (section: NavSection) => void;
}

type AxisMode = "lifecycle_exposure" | "c_vs_e";

interface RiskPoint {
  eq: EquipmentType;
  assessment: ObsolescenceAssessment | null;
  deployedAssets: CnsAsset[];
  linkedConsiderations: ConsiderationItem[];
  lifecycleStatus: string;
  exposureLevel: string;
  cScore: number;
  eScore: number;
  rIndex: number;
}

const EXPOSURE_ROWS = [
  "Critical",
  "High",
  "Moderate",
  "Low",
  "Not yet determined",
] as const;

const SHORT_LIFECYCLE: Record<string, string> = {
  Supported: "Supported",
  "Support at risk": "At Risk",
  "End of sale announced": "EoSale",
  "End of support announced": "EoSupport",
  "Unsupported but maintainable": "Unsup (Maint)",
  "Unsupported and increasingly unmaintainable": "Unsup (Unmaint)",
  "No viable support or replacement route": "No Route",
};

function getCellTone(rowIdx: number, colIdx: number, count: number, mode: AxisMode): string {
  if (count === 0) return "bg-stone-50 border-stone-200 text-stone-400";
  if (mode === "lifecycle_exposure") {
    // rowIdx 0 = Critical, 1 = High, 2 = Moderate, 3 = Low, 4 = Not yet determined
    if (rowIdx === 0 || (rowIdx === 1 && colIdx >= 4)) {
      return "bg-rose-100 border-rose-300 text-rose-950 hover:border-rose-500";
    }
    if (rowIdx === 1 || (rowIdx === 2 && colIdx >= 3)) {
      return "bg-amber-100 border-amber-300 text-amber-950 hover:border-amber-500";
    }
    if (rowIdx === 2 || colIdx >= 2) {
      return "bg-amber-50 border-amber-200 text-amber-900 hover:border-amber-400";
    }
    if (rowIdx === 4) {
      return "bg-stone-100 border-stone-300 text-stone-800 hover:border-stone-500";
    }
    return "bg-emerald-50 border-emerald-200 text-emerald-950 hover:border-emerald-400";
  }
  // c_vs_e: rowIdx 0 => C=5, colIdx 4 => E=5
  const cVal = 5 - rowIdx;
  const eVal = colIdx + 1;
  const ce = cVal * eVal;
  if (ce >= 16) return "bg-rose-100 border-rose-300 text-rose-950 hover:border-rose-500";
  if (ce >= 9) return "bg-amber-100 border-amber-300 text-amber-950 hover:border-amber-500";
  if (ce >= 4) return "bg-amber-50 border-amber-200 text-amber-900 hover:border-amber-400";
  return "bg-emerald-50 border-emerald-200 text-emerald-950 hover:border-emerald-400";
}

export function RiskHeatmap({
  equipmentTypes,
  assets,
  assessments,
  considerations,
  onNavigate,
}: RiskHeatmapProps) {
  const [axisMode, setAxisMode] = useState<AxisMode>("lifecycle_exposure");
  const [hoveredPoint, setHoveredPoint] = useState<RiskPoint | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<RiskPoint | null>(null);

  const points = useMemo<RiskPoint[]>(() => {
    return equipmentTypes.map((eq) => {
      const matchingAssessments = assessments
        .filter((a) => a.equipmentTypeId === eq.id || a.assetId === eq.id)
        .sort((a, b) => b.version - a.version);
      const latest = matchingAssessments[0] ?? null;
      const deployedAssets = assets.filter((a) => a.equipmentTypeId === eq.id);
      const linkedConsiderations = considerations.filter((c) =>
        (c.equipmentTypeIds ?? []).includes(eq.id)
      );
      return {
        eq,
        assessment: latest,
        deployedAssets,
        linkedConsiderations,
        lifecycleStatus: latest?.lifecycleStatus || eq.lifecycleStatus,
        exposureLevel: latest?.exposureLevel || "Not yet determined",
        cScore: latest?.cScore ?? 1,
        eScore: latest?.eScore ?? 1,
        rIndex: latest?.rIndex ?? 0,
      };
    });
  }, [equipmentTypes, assets, assessments, considerations]);

  const rows =
    axisMode === "lifecycle_exposure"
      ? [...EXPOSURE_ROWS]
      : ["C=5 (Catastrophic)", "C=4 (Major)", "C=3 (Moderate)", "C=2 (Minor)", "C=1 (Negligible)"];

  const cols =
    axisMode === "lifecycle_exposure"
      ? [...LIFECYCLE_STATUSES]
      : ["E=1 (Rare)", "E=2 (Low)", "E=3 (Medium)", "E=4 (High)", "E=5 (Imminent)"];

  const getCellPoints = (rIdx: number, cIdx: number): RiskPoint[] => {
    if (axisMode === "lifecycle_exposure") {
      const exp = EXPOSURE_ROWS[rIdx];
      const lc = LIFECYCLE_STATUSES[cIdx];
      return points.filter((p) => p.exposureLevel === exp && p.lifecycleStatus === lc);
    }
    const targetC = 5 - rIdx;
    const targetE = cIdx + 1;
    return points.filter((p) => p.cScore === targetC && p.eScore === targetE);
  };

  return (
    <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Grid3X3 className="w-4 h-4 text-amber-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            2-Axis Equipment Risk Heatmap
          </h3>
          <HelpTip text="Hover any Equipment Type badge to preview its exposure, R-Index, and deployed footprint. Click to inspect the full Equipment Type, Assessment, and Considerations record." />
        </div>

        <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setAxisMode("lifecycle_exposure")}
            className={`px-2.5 py-1 rounded-md font-medium ${
              axisMode === "lifecycle_exposure"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Lifecycle × Exposure
          </button>
          <button
            type="button"
            onClick={() => setAxisMode("c_vs_e")}
            className={`px-2.5 py-1 rounded-md font-medium ${
              axisMode === "c_vs_e"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Consequence (C) × Exposure (E)
          </button>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="p-6 text-center text-xs text-stone-500 border border-dashed border-stone-200 rounded-lg">
          No Equipment Types registered yet. Load the sample portfolio or create an Equipment Type to populate the heatmap.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className="p-1.5 text-left text-stone-500 font-semibold w-36">
                  {axisMode === "lifecycle_exposure" ? "Exposure \\ Lifecycle" : "Consequence \\ Exposure"}
                </th>
                {cols.map((col) => (
                  <th
                    key={col}
                    className="p-1.5 text-center text-stone-600 font-semibold border-b border-stone-200"
                    title={col}
                  >
                    {axisMode === "lifecycle_exposure" ? SHORT_LIFECYCLE[col] ?? col : col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={row}>
                  <td className="p-1.5 font-semibold text-stone-700 border-r border-stone-200 align-top">
                    {row}
                  </td>
                  {cols.map((col, cIdx) => {
                    const cellPoints = getCellPoints(rIdx, cIdx);
                    const tone = getCellTone(rIdx, cIdx, cellPoints.length, axisMode);
                    return (
                      <td key={col} className="p-1 align-top">
                        <div
                          className={`min-h-[54px] rounded-lg border p-1.5 transition-colors ${tone}`}
                        >
                          {cellPoints.length === 0 ? (
                            <div className="text-[10px] opacity-40 text-center pt-2">—</div>
                          ) : (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-bold">
                                <span>{cellPoints.length} type{cellPoints.length === 1 ? "" : "s"}</span>
                                <span className="opacity-75">
                                  {cellPoints.reduce((s, p) => s + p.deployedAssets.length, 0)} inst
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {cellPoints.map((pt) => (
                                  <button
                                    key={pt.eq.id}
                                    type="button"
                                    onMouseEnter={() => setHoveredPoint(pt)}
                                    onMouseLeave={() =>
                                      setHoveredPoint((curr) =>
                                        curr?.eq.id === pt.eq.id ? null : curr
                                      )
                                    }
                                    onClick={() => setSelectedPoint(pt)}
                                    className="px-1.5 py-0.5 rounded bg-white/90 border border-stone-300 text-[10px] font-mono font-semibold text-stone-900 hover:bg-stone-900 hover:text-white transition-colors"
                                  >
                                    {pt.eq.code}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mouse-over live detail bar */}
      <div className="min-h-[44px] rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 flex items-center justify-between gap-3 text-xs">
        {hoveredPoint ? (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-stone-900 text-white font-mono text-[10px] font-bold">
                {hoveredPoint.eq.code}
              </span>
              <span className="font-bold text-stone-900">{hoveredPoint.eq.name}</span>
              <span className="text-stone-500">
                ({hoveredPoint.eq.cnsDomain} · {hoveredPoint.deployedAssets.length} deployed)
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] shrink-0">
              <span>
                Lifecycle: <strong>{hoveredPoint.lifecycleStatus}</strong>
              </span>
              <span>
                Exposure: <strong>{hoveredPoint.exposureLevel}</strong>
              </span>
              <span>
                R-Index: <strong>{hoveredPoint.rIndex || "N/A"}</strong>
              </span>
              <span>
                Risks: <strong>{hoveredPoint.linkedConsiderations.length}</strong>
              </span>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-stone-500">
            <Info className="w-3.5 h-3.5 text-amber-600" />
            Hover an Equipment Type code above for quick details, or click it to open the full record.
          </div>
        )}
      </div>

      {/* Full Record Modal on Click */}
      {selectedPoint && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  {selectedPoint.eq.code} — {selectedPoint.eq.name}
                </h3>
                <p className="text-[11px] text-stone-500">
                  {selectedPoint.eq.manufacturer} {selectedPoint.eq.model} ·{" "}
                  {selectedPoint.eq.cnsDomain} · DA: {selectedPoint.eq.designAuthority || "TBD"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPoint(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-200">
                  <div className="text-[10px] text-stone-500">Lifecycle Status</div>
                  <div className="font-bold text-stone-900">{selectedPoint.lifecycleStatus}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-200">
                  <div className="text-[10px] text-stone-500">Exposure Level</div>
                  <div className="font-bold text-stone-900">{selectedPoint.exposureLevel}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-200">
                  <div className="text-[10px] text-stone-500">Prioritisation (R-Index)</div>
                  <div className="font-bold text-stone-900">
                    {selectedPoint.rIndex || "Unassessed"}{" "}
                    {selectedPoint.assessment
                      ? `(C=${selectedPoint.cScore} E=${selectedPoint.eScore} T=${selectedPoint.assessment.tScore} M=${selectedPoint.assessment.mScore})`
                      : ""}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-200">
                  <div className="text-[10px] text-stone-500">Conformity / EoS</div>
                  <div className="font-bold text-stone-900">
                    {selectedPoint.eq.conformityRoute || "TBD"} ·{" "}
                    {selectedPoint.eq.endOfSupportDate || "No EoS"}
                  </div>
                </div>
              </div>

              {selectedPoint.assessment && (
                <div className="p-3 rounded-lg border border-stone-200 bg-stone-50 space-y-1.5">
                  <div className="font-bold text-stone-900">
                    Latest Assessment (v{selectedPoint.assessment.version} ·{" "}
                    {selectedPoint.assessment.approvalState} ·{" "}
                    {selectedPoint.assessment.interventionHorizon})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-stone-700">
                    {selectedPoint.assessment.manufacturerNotes && (
                      <div>
                        <strong>Manufacturer:</strong> {selectedPoint.assessment.manufacturerNotes}
                      </div>
                    )}
                    {selectedPoint.assessment.maintainabilityNotes && (
                      <div>
                        <strong>Maintainability:</strong>{" "}
                        {selectedPoint.assessment.maintainabilityNotes}
                      </div>
                    )}
                    {selectedPoint.assessment.safetyNotes && (
                      <div>
                        <strong>Safety:</strong> {selectedPoint.assessment.safetyNotes}
                      </div>
                    )}
                    {selectedPoint.assessment.securityNotes && (
                      <div>
                        <strong>Security:</strong> {selectedPoint.assessment.securityNotes}
                      </div>
                    )}
                    {selectedPoint.assessment.regulatoryNotes && (
                      <div>
                        <strong>Regulatory:</strong> {selectedPoint.assessment.regulatoryNotes}
                      </div>
                    )}
                    {selectedPoint.assessment.economicNotes && (
                      <div>
                        <strong>Economic:</strong> {selectedPoint.assessment.economicNotes}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="font-bold text-stone-900">
                  Deployed Asset Instances ({selectedPoint.deployedAssets.length})
                </div>
                {selectedPoint.deployedAssets.length === 0 ? (
                  <p className="text-stone-500">No deployed instances linked to this Equipment Type.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPoint.deployedAssets.map((a) => (
                      <span
                        key={a.id}
                        className="px-2 py-1 rounded border border-stone-200 bg-stone-50 text-[11px]"
                      >
                        <strong className="font-mono">{a.code}</strong> — {a.name}{" "}
                        {a.location ? `(${a.location})` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-stone-900">
                  Shared Considerations & Risks ({selectedPoint.linkedConsiderations.length})
                </div>
                {selectedPoint.linkedConsiderations.length === 0 ? (
                  <p className="text-stone-500">No shared considerations linked to this Equipment Type.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedPoint.linkedConsiderations.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded border border-amber-200 bg-amber-50/50 space-y-0.5"
                      >
                        <div className="font-semibold text-stone-900">
                          [{c.considerationType} · {c.domain}] {c.description}
                        </div>
                        {c.consequence && (
                          <div className="text-[11px] text-stone-600">
                            <strong>Consequence:</strong> {c.consequence}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-stone-200 bg-stone-50 flex justify-between items-center text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPoint(null);
                    onNavigate("assessments");
                  }}
                  className="px-3 py-1.5 rounded border border-stone-300 bg-white text-stone-800 font-medium hover:bg-stone-100"
                >
                  Open Assessments
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPoint(null);
                    onNavigate("considerations");
                  }}
                  className="px-3 py-1.5 rounded border border-stone-300 bg-white text-stone-800 font-medium hover:bg-stone-100"
                >
                  Open Considerations
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPoint(null)}
                className="px-4 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
