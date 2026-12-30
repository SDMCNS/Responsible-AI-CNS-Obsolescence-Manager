import { AlertTriangle, CheckCircle2, Compass, ShieldAlert } from "lucide-react";
import {
  INTERVENTION_HORIZONS,
  LIFECYCLE_STATUSES,
} from "../data/frameworksAndRegs";
import type { NavSection, WorkspaceBundle } from "../types/cns";
import { RiskHeatmap } from "./RiskHeatmap";
import { HelpTip } from "./shared/HelpTip";

interface DashboardViewProps {
  bundle: WorkspaceBundle;
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({ bundle, onNavigate }: DashboardViewProps) {
  const { equipmentTypes, assets, assessments, considerations, decisions, actions, regApplicability } = bundle;

  const assessedEqIds = new Set(assessments.map((a) => a.equipmentTypeId || a.assetId));
  const unassessedTypesCount = equipmentTypes.filter((eq) => !assessedEqIds.has(eq.id)).length;
  const criticalHigh = assessments.filter(
    (a) => a.exposureLevel === "Critical" || a.exposureLevel === "High",
  ).length;
  const openConsiderations = considerations.filter((c) => c.status === "Open").length;
  const decisionsAwaiting = decisions.filter((d) =>
    ["Preparation", "Under review", "Awaiting approval"].includes(d.status),
  ).length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-base font-bold text-stone-900">
            CNS Obsolescence Portfolio Dashboard
          </h2>
          <p className="text-xs text-stone-500">
            Consolidated lifecycle exposure, dependencies, and governance position. All indicators
            drill down to source records.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200 text-[11px] text-stone-600">
          <HelpTip text="Per CNS Assurance policy, this dashboard does not compute an overall organisational safety score from obsolescence data." />
          Safety assessment remains within ANSP SMS
        </span>
      </div>

      {/* A. Portfolio Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {
            label: "CNS Assets / Equipment Types",
            value: `${assets.length} / ${equipmentTypes.length}`,
            target: "portfolio" as NavSection,
            tone: "stone",
          },
          {
            label: "Assessed / Unassessed Types",
            value: `${assessedEqIds.size} / ${unassessedTypesCount}`,
            target: "assessments" as NavSection,
            tone: unassessedTypesCount > 0 ? "amber" : "emerald",
          },
          {
            label: "Critical & High Exposure",
            value: criticalHigh,
            target: "assessments" as NavSection,
            tone: criticalHigh > 0 ? "rose" : "emerald",
          },
          {
            label: "Decisions Awaiting Approval",
            value: decisionsAwaiting,
            target: "resolution" as NavSection,
            tone: decisionsAwaiting > 0 ? "amber" : "emerald",
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.target)}
            className="text-left bg-white border border-stone-200 rounded-xl p-4 hover:border-amber-400 transition-colors"
          >
            <div className="text-[11px] font-medium text-stone-500">{card.label}</div>
            <div
              className={`text-2xl font-bold mt-1 ${
                card.tone === "rose"
                  ? "text-rose-700"
                  : card.tone === "amber"
                    ? "text-amber-700"
                    : card.tone === "emerald"
                      ? "text-emerald-700"
                      : "text-stone-900"
              }`}
            >
              {card.value}
            </div>
          </button>
        ))}
      </div>

      {/* 2-Axis Visual Risk Heatmap */}
      <RiskHeatmap
        equipmentTypes={equipmentTypes}
        assets={assets}
        assessments={assessments}
        considerations={considerations}
        onNavigate={onNavigate}
      />

      {/* B. Lifecycle Exposure & C. Intervention Horizon */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-amber-600" />
            Lifecycle Support Position
          </h3>
          <div className="space-y-1.5 text-xs">
            {LIFECYCLE_STATUSES.map((st) => {
              const count = assets.filter((a) => a.lifecycleStatus === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onNavigate("portfolio")}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-stone-50 hover:bg-stone-100 text-stone-700"
                >
                  <span>{st}</span>
                  <span className="font-bold text-stone-900">{count}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            Intervention Horizon & Regulatory Position
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {INTERVENTION_HORIZONS.map((h) => {
              const count = assessments.filter((a) => a.interventionHorizon === h).length;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => onNavigate("assessments")}
                  className="p-2.5 rounded-lg border border-stone-200 bg-stone-50 hover:border-amber-400 text-left"
                >
                  <div className="text-[11px] text-stone-500">{h}</div>
                  <div className="text-lg font-bold text-stone-900">{count}</div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-stone-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-stone-600">Open Regulatory Questions / Actions:</span>
              <button
                type="button"
                onClick={() => onNavigate("library")}
                className="font-bold text-amber-800 hover:underline"
              >
                {
                  regApplicability.filter((r) =>
                    r.status.includes("Open") || r.status.includes("Action"),
                  ).length
                }
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-600">Open Considerations / Risks:</span>
              <button
                type="button"
                onClick={() => onNavigate("considerations")}
                className="font-bold text-amber-800 hover:underline"
              >
                {openConsiderations}
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-600">Active Delivery Actions:</span>
              <button
                type="button"
                onClick={() => onNavigate("actions")}
                className="font-bold text-stone-900 hover:underline"
              >
                {actions.filter((a) => a.status !== "Completed").length}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* E. Management Attention */}
      <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          Management Attention
        </h3>
        {assets.length === 0 ? (
          <p className="text-xs text-stone-500">
            No assets registered yet. Click <strong>Load ANSP Sample Portfolio</strong> in the top
            bar or add an asset in CNS Portfolio.
          </p>
        ) : (
          <div className="space-y-1.5 text-xs">
            {assets
              .filter(
                (a) =>
                  a.lifecycleStatus.includes("Unsupported") ||
                  a.lifecycleStatus.includes("End of support") ||
                  a.lifecycleStatus.includes("at risk"),
              )
              .map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onNavigate("portfolio")}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-amber-200 bg-amber-50/60 hover:bg-amber-100/70 text-left"
                >
                  <div>
                    <span className="font-bold text-stone-900">
                      {a.code} — {a.name}
                    </span>
                    <span className="ml-2 text-[11px] text-stone-600">
                      ({a.cnsDomain} · EoS: {a.endOfSupportDate || "N/A"})
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-amber-300 text-amber-900 text-[10px] font-semibold">
                    {a.lifecycleStatus}
                  </span>
                </button>
              ))}
            {assets.every((a) => a.lifecycleStatus === "Supported") && (
              <div className="flex items-center gap-2 text-emerald-700 text-xs">
                <CheckCircle2 className="w-4 h-4" /> All registered assets are currently Supported.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
