import { useState } from "react";
import { Download, FileBarChart2 } from "lucide-react";
import { computeTotalLifecycleCost } from "../data/frameworksAndRegs";
import type { WorkspaceBundle } from "../types/cns";

interface ReportsViewProps {
  bundle: WorkspaceBundle;
  onExportReport: (title: string, content: string) => Promise<void>;
}

type ReportKind =
  | "asset_assessment"
  | "cns_risk"
  | "resolution_strategy"
  | "management_assurance"
  | "regulatory_pack";

const REPORTS: Array<{ id: ReportKind; label: string }> = [
  { id: "asset_assessment", label: "A. Asset Obsolescence Assessment Report" },
  { id: "cns_risk", label: "B. CNS Obsolescence Risk Report" },
  { id: "resolution_strategy", label: "C. Resolution Strategy Report" },
  { id: "management_assurance", label: "D. Management Assurance Report" },
  { id: "regulatory_pack", label: "E. Regulatory Assurance Pack" },
];

export function ReportsView({ bundle, onExportReport }: ReportsViewProps) {
  const [kind, setKind] = useState<ReportKind>("management_assurance");
  const now = new Date().toISOString();

  const buildReportText = (): string => {
    const lines: string[] = [];
    const title = REPORTS.find((r) => r.id === kind)?.label ?? "CNS Report";
    lines.push(`# ${title}`);
    lines.push(`- **Generated:** ${now}`);
    lines.push(`- **Snapshot Scope:** ${bundle.equipmentTypes.length} equipment types, ${bundle.assets.length} deployed CNS assets, ${bundle.evidence.length} evidence records, ${bundle.assessments.length} assessments\n`);

    if (kind === "management_assurance" || kind === "cns_risk") {
      lines.push("## Portfolio Exposure Summary\n");
      for (const a of bundle.assets) {
        const ass = bundle.assessments.find(
          (x) => (a.equipmentTypeId && x.equipmentTypeId === a.equipmentTypeId) || x.assetId === a.id
        );
        lines.push(
          `- **${a.code} — ${a.name}** (${a.cnsDomain}): Lifecycle = *${a.lifecycleStatus}*, Exposure = *${ass?.exposureLevel ?? "Unassessed"}*, R-Index = ${ass?.rIndex ?? "N/A"}`,
        );
      }
      lines.push("\n## Open Considerations & Shared Equipment-Type Risks\n");
      for (const c of bundle.considerations) {
        const eqNames = (c.equipmentTypeIds ?? [])
          .map((eid) => bundle.equipmentTypes.find((e) => e.id === eid)?.code ?? eid)
          .join(", ");
        lines.push(`- [${c.considerationType} | ${c.domain}${eqNames ? ` | Types: ${eqNames}` : ""}] ${c.description} (Status: ${c.status})`);
      }
    } else if (kind === "asset_assessment") {
      lines.push("## Detailed Equipment Type Assessments\n");
      for (const ass of bundle.assessments) {
        const eq = bundle.equipmentTypes.find((x) => x.id === (ass.equipmentTypeId || ass.assetId));
        const asset = bundle.assets.find((x) => x.id === ass.assetId);
        const label = eq ? `${eq.code} — ${eq.name}` : (asset ? `${asset.code} — ${asset.name}` : ass.assetId);
        lines.push(`### ${label} (v${ass.version})`);
        lines.push(`- Lifecycle: ${ass.lifecycleStatus} | Exposure: ${ass.exposureLevel} | R = ${ass.rIndex}`);
        lines.push(`- Safety Notes: ${ass.safetyNotes}`);
        lines.push(`- Security Notes: ${ass.securityNotes}`);
        lines.push(`- Regulatory Notes: ${ass.regulatoryNotes}\n`);
      }
    } else if (kind === "resolution_strategy") {
      lines.push("## Resolution Options, Decisions & Deployment Verification\n");
      for (const o of bundle.resolutionOptions) {
        lines.push(
          `- **${o.title}** (${o.strategyType}): Total 9-Category LCC €${computeTotalLifecycleCost(o)}k, ${o.durationMonths}m, Residual: ${o.residualExposure} (${o.impactedAssetIds?.length ?? 0} deployed instances)`,
        );
      }
      for (const d of bundle.decisions) {
        lines.push(`\n### Decision: ${d.title} (${d.status})\n${d.decisionRequired}\nSeal: ${d.sealHash ?? "Not yet sealed"}`);
      }
      for (const act of bundle.actions) {
        const deps = act.deployments ?? [];
        const verified = deps.filter((d) => d.status === "Deployed & Verified").length;
        lines.push(`- Action: **${act.description}** [${act.status}] — Verified ${verified}/${deps.length} deployed instances`);
      }
    } else {
      lines.push("## Regulatory Applicability Matrix (Evidence Pack — Not a Declaration of Compliance)\n");
      for (const r of bundle.regApplicability) {
        lines.push(`- **${r.regSourceId}** (${r.articleRef}): ${r.status} — ${r.notes}`);
      }
    }

    return lines.join("\n");
  };

  const preview = buildReportText();
  const title = REPORTS.find((r) => r.id === kind)?.label ?? "Report";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="bg-white border border-stone-200 rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <FileBarChart2 className="w-4 h-4 text-amber-600" />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as ReportKind)}
            className="px-3 py-1.5 rounded-md border border-stone-300 bg-white text-xs font-semibold"
          >
            {REPORTS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onExportReport(title, preview)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
        >
          <Download className="w-3.5 h-3.5" /> Export Frozen Snapshot (.md)
        </button>
      </div>

      <pre className="bg-white border border-stone-200 rounded-xl p-6 text-xs text-stone-800 whitespace-pre-wrap font-mono leading-relaxed">
        {preview}
      </pre>
    </div>
  );
}
