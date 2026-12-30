import { useState } from "react";
import { Lock, Plus, Scale } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { computeTotalLifecycleCost } from "../data/frameworksAndRegs";
import type {
  AttachedFile,
  CnsAsset,
  EquipmentType,
  EvaluationCriterion,
  GovernanceDecision,
  ResolutionOption,
} from "../types/cns";
import { AttachmentList } from "./shared/AttachmentList";
import { HelpTip } from "./shared/HelpTip";

interface ResolutionDecisionsViewProps {
  equipmentTypes: EquipmentType[];
  assets: CnsAsset[];
  options: ResolutionOption[];
  criteria: EvaluationCriterion[];
  decisions: GovernanceDecision[];
  attachments: AttachedFile[];
  onUpsertOption: (o: ResolutionOption) => Promise<void>;
  onUpsertDecision: (d: GovernanceDecision) => Promise<void>;
  onSignDecision: (id: string, signedBy: string, status: string) => Promise<void>;
  onApproveFunding: (decisionId: string, approvedBy: string) => Promise<void>;
  onAttachFile: (targetType: string, targetId: string, sourcePath: string) => Promise<void>;
}

const STRATEGIES = [
  "Continue with monitoring",
  "Repair and refurbishment",
  "Alternative sourcing",
  "Strategic spares",
  "Extended manufacturer support",
  "Reverse engineering",
  "Functional substitution",
  "System redesign",
  "Full system replacement",
  "Shared or collaborative mitigation",
];

export function ResolutionDecisionsView({
  equipmentTypes,
  assets,
  options,
  criteria,
  decisions,
  attachments,
  onUpsertOption,
  onUpsertDecision,
  onSignDecision,
  onApproveFunding,
  onAttachFile,
}: ResolutionDecisionsViewProps) {
  const [fundingApprovers, setFundingApprovers] = useState<Record<string, string>>({});
  const [optAsset, setOptAsset] = useState(assets[0]?.id ?? "");
  const [optEqIds, setOptEqIds] = useState<string[]>([]);
  const [optImpactedIds, setOptImpactedIds] = useState<string[]>([]);
  const [optTitle, setOptTitle] = useState("");
  const [optStrategy, setOptStrategy] = useState(STRATEGIES[6]);
  const [costs, setCosts] = useState({
    continuedSupportCost: 100,
    maintenanceCost: 80,
    sparePartsCost: 60,
    mitigationCost: 200,
    replacementCost: 0,
    transitionCost: 90,
    trainingCost: 25,
    decommissioningCost: 10,
    residualSupportCost: 30,
  });
  const [duration, setDuration] = useState(12);

  const [decTitle, setDecTitle] = useState("");
  const [decReq, setDecReq] = useState("");
  const [signerNames, setSignerNames] = useState<Record<string, string>>({});
  const [selectedChoice, setSelectedChoice] = useState<Record<string, string>>({});
  const [rationales, setRationales] = useState<Record<string, string>>({});

  const computeWeightedScore = (opt: ResolutionOption): string => {
    try {
      const parsed = JSON.parse(opt.criteriaScoresJson || "{}") as Record<string, number>;
      if (criteria.length === 0) return "—";
      let total = 0;
      let wSum = 0;
      for (const c of criteria) {
        const val = parsed[c.id] ?? 0;
        total += val * c.weight;
        wSum += c.weight;
      }
      return wSum > 0 ? (total / wSum).toFixed(2) : "—";
    } catch {
      return "—";
    }
  };

  const toggleOptEq = (eqId: string) => {
    const nextEq = optEqIds.includes(eqId)
      ? optEqIds.filter((x) => x !== eqId)
      : [...optEqIds, eqId];
    setOptEqIds(nextEq);
    const matching = assets
      .filter((a) => a.equipmentTypeId && nextEq.includes(a.equipmentTypeId))
      .map((a) => a.id);
    setOptImpactedIds(matching);
  };

  const addOption = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = optImpactedIds[0] || optAsset || assets[0]?.id || "";
    if (!optTitle.trim()) return;
    await onUpsertOption({
      id: uuidv4(),
      assetId: target,
      equipmentTypeIds: optEqIds,
      impactedAssetIds: optImpactedIds,
      title: optTitle.trim(),
      strategyType: optStrategy,
      description: "",
      designAuthImplications: "",
      regulatoryImplications: "",
      safetyRequirements: "",
      cybersecurityImplications: "",
      ...costs,
      durationMonths: duration,
      residualExposure: "Moderate",
      criteriaScoresJson: "{}",
      pros: "",
      cons: "",
      createdAt: new Date().toISOString(),
    });
    setOptTitle("");
  };

  const addDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decTitle.trim()) return;
    await onUpsertDecision({
      id: uuidv4(),
      title: decTitle.trim(),
      assetId: assets[0]?.id ?? null,
      equipmentTypeIds: optEqIds,
      impactedAssetIds: optImpactedIds,
      owner: "Obsolescence Manager",
      approverRole: "Decision authority",
      decisionRequired: decReq.trim(),
      optionsSummary: "",
      constraintsAssumptions: "",
      selectedDecision: "",
      rationale: "",
      dissentingViews: "",
      residualExposure: "",
      conditions: "",
      status: "Under review",
      signedBy: "",
      signedAt: null,
      fundingApprovedBy: "",
      fundingApprovedAt: null,
      sealHash: null,
      pinnedRefsJson: "{}",
      updatedAt: new Date().toISOString(),
    });
    setDecTitle("");
    setDecReq("");
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-600" />
            Resolution Options, 9-Category Lifecycle Cost (€k) & Weighted Criteria
          </h2>
          <HelpTip
            align="right"
            text="Sums all 9 Spec §6 cost categories (Continued Support, Maintenance, Spares, Mitigation, Replacement, Transition, Training, Decommissioning, Residual Support). Never auto-selects a preferred option."
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500">
                <th className="py-2 pr-2">Option</th>
                <th className="py-2 pr-2">Strategy</th>
                <th className="py-2 pr-2">Support/Maint/Spares</th>
                <th className="py-2 pr-2">Mitig/Repl/Trans</th>
                <th className="py-2 pr-2">Train/Decom/Resid</th>
                <th className="py-2 pr-2">Total LCC (€k)</th>
                <th className="py-2 pr-2">Weighted</th>
                <th className="py-2">Residual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {options.map((o) => {
                const total = computeTotalLifecycleCost(o);
                return (
                  <tr key={o.id}>
                    <td className="py-2 pr-2 font-semibold text-stone-900">{o.title}</td>
                    <td className="py-2 pr-2 text-stone-600">{o.strategyType}</td>
                    <td className="py-2 pr-2 font-mono text-[11px]">
                      {o.continuedSupportCost}/{o.maintenanceCost}/{o.sparePartsCost}
                    </td>
                    <td className="py-2 pr-2 font-mono text-[11px]">
                      {o.mitigationCost}/{o.replacementCost}/{o.transitionCost}
                    </td>
                    <td className="py-2 pr-2 font-mono text-[11px]">
                      {o.trainingCost}/{o.decommissioningCost}/{o.residualSupportCost}
                    </td>
                    <td className="py-2 pr-2 font-mono font-bold text-stone-900">
                      {total.toFixed(0)}
                    </td>
                    <td className="py-2 pr-2 font-mono text-amber-800">
                      {computeWeightedScore(o)}
                    </td>
                    <td className="py-2">{o.residualExposure}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <form onSubmit={addOption} className="pt-3 border-t border-stone-200 space-y-2 text-xs">
          <div className="flex flex-wrap gap-1.5 p-2 rounded border border-stone-200 bg-stone-50 max-h-20 overflow-y-auto">
            <span className="text-[11px] font-semibold text-stone-600 mr-1">
              Equipment Type(s):
            </span>
            {equipmentTypes.map((eq) => {
              const checked = optEqIds.includes(eq.id);
              return (
                <label
                  key={eq.id}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
                    checked
                      ? "bg-amber-100 border-amber-400 text-amber-950 font-semibold"
                      : "bg-white border-stone-200 text-stone-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOptEq(eq.id)}
                  />
                  {eq.code}
                </label>
              );
            })}
            {optImpactedIds.length > 0 && (
              <span className="ml-auto text-[10px] text-emerald-800 font-semibold">
                {optImpactedIds.length} deployed instance(s) targeted
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            <select
              value={optAsset}
              onChange={(e) => setOptAsset(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={optTitle}
              onChange={(e) => setOptTitle(e.target.value)}
              placeholder="Option title..."
              className="md:col-span-2 px-2 py-1.5 rounded border border-stone-300"
            />
            <select
              value={optStrategy}
              onChange={(e) => setOptStrategy(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              {STRATEGIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!optTitle.trim() || assets.length === 0}
              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Add Option
            </button>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-2 text-[11px] text-stone-600">
            {(
              [
                ["Support €k", "continuedSupportCost"],
                ["Maint €k", "maintenanceCost"],
                ["Spares €k", "sparePartsCost"],
                ["Mitigation €k", "mitigationCost"],
                ["Replace €k", "replacementCost"],
                ["Transition €k", "transitionCost"],
                ["Training €k", "trainingCost"],
                ["Decomm €k", "decommissioningCost"],
                ["Residual €k", "residualSupportCost"],
              ] as const
            ).map(([lbl, key]) => (
              <label key={key} className="flex items-center justify-between gap-1 bg-stone-50 px-2 py-1 rounded border border-stone-200">
                <span>{lbl}</span>
                <input
                  type="number"
                  value={costs[key]}
                  onChange={(e) => setCosts({ ...costs, [key]: Number(e.target.value) || 0 })}
                  className="w-16 px-1 py-0.5 rounded border border-stone-300 bg-white text-right"
                />
              </label>
            ))}
            <label className="flex items-center justify-between gap-1 bg-stone-50 px-2 py-1 rounded border border-stone-200">
              <span>Months</span>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) || 1)}
                className="w-16 px-1 py-0.5 rounded border border-stone-300 bg-white text-right"
              />
            </label>
          </div>
        </form>
      </section>

      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-stone-900">
          Governance Decisions, Pinned Versions & SHA-256 Seals ({decisions.length})
        </h2>

        <div className="space-y-3">
          {decisions.map((d) => {
            const isApproved = d.status === "Approved" || d.status === "Approved with conditions";
            const signer = signerNames[d.id] ?? (d.signedBy || "Chief Safety & Governance Officer");
            const fundingApprover =
              fundingApprovers[d.id] ?? (d.fundingApprovedBy || "Director of Finance & Capital");
            const choice = selectedChoice[d.id] ?? d.selectedDecision;
            const rat = rationales[d.id] ?? d.rationale;

            return (
              <div
                key={d.id}
                className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="font-bold text-stone-900">{d.title}</div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      isApproved
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {d.status}
                  </span>
                </div>
                <p className="text-stone-700">{d.decisionRequired}</p>
                <div className="text-[11px] text-stone-500">
                  Owner: <strong>{d.owner}</strong> · Approver Role: <strong>{d.approverRole}</strong>
                  {(d.equipmentTypeIds?.length ?? 0) > 0 && (
                    <>
                      {" "}
                      · Types:{" "}
                      <strong>
                        {d.equipmentTypeIds
                          .map((eid) => equipmentTypes.find((e) => e.id === eid)?.code ?? eid)
                          .join(", ")}
                      </strong>
                    </>
                  )}
                  {(d.impactedAssetIds?.length ?? 0) > 0 && (
                    <>
                      {" "}
                      · Impacted Deployed Assets: <strong>{d.impactedAssetIds.length}</strong>
                    </>
                  )}
                </div>

                {d.fundingApprovedAt ? (
                  <div className="px-2.5 py-1.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
                    <strong>Funding Approved:</strong> {d.fundingApprovedBy} ({d.fundingApprovedAt})
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    <input
                      type="text"
                      value={fundingApprover}
                      onChange={(e) =>
                        setFundingApprovers({ ...fundingApprovers, [d.id]: e.target.value })
                      }
                      placeholder="Finance authority..."
                      className="px-2.5 py-1 rounded border border-stone-300 bg-white text-[11px]"
                    />
                    <button
                      type="button"
                      disabled={!fundingApprover.trim()}
                      onClick={() => onApproveFunding(d.id, fundingApprover.trim())}
                      className="px-2.5 py-1 rounded border border-amber-300 bg-amber-50 text-amber-900 font-medium hover:bg-amber-100 disabled:opacity-40 text-[11px]"
                    >
                      Approve Funding (Finance)
                    </button>
                  </div>
                )}

                {isApproved ? (
                  <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-950 space-y-0.5">
                    <div>
                      <strong>Approved Decision:</strong> {d.selectedDecision || d.title}
                    </div>
                    <div>
                      <strong>Signed By:</strong> {d.signedBy} ({d.signedAt})
                    </div>
                    <div className="font-mono text-[10px]">SHA-256 Seal: {d.sealHash}</div>
                    <div className="font-mono text-[10px] text-emerald-800">
                      Pinned Versions: {d.pinnedRefsJson}
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-stone-200 space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={choice}
                        onChange={(e) =>
                          setSelectedChoice({ ...selectedChoice, [d.id]: e.target.value })
                        }
                        placeholder="Selected decision..."
                        className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                      />
                      <input
                        type="text"
                        value={rat}
                        onChange={(e) =>
                          setRationales({ ...rationales, [d.id]: e.target.value })
                        }
                        placeholder="Decision rationale..."
                        className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <input
                        type="text"
                        value={signer}
                        onChange={(e) =>
                          setSignerNames({ ...signerNames, [d.id]: e.target.value })
                        }
                        placeholder="Approving authority name..."
                        className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpsertDecision({
                              ...d,
                              selectedDecision: choice,
                              rationale: rat,
                            })
                          }
                          className="px-3 py-1.5 rounded border border-stone-300 bg-white text-stone-700 font-medium hover:bg-stone-100"
                        >
                          Save Draft
                        </button>
                        <button
                          type="button"
                          disabled={!signer.trim()}
                          onClick={async () => {
                            await onUpsertDecision({
                              ...d,
                              selectedDecision: choice,
                              rationale: rat,
                            });
                            await onSignDecision(d.id, signer.trim(), "Approved");
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-700 text-white font-medium hover:bg-emerald-800 disabled:opacity-40"
                        >
                          <Lock className="w-3.5 h-3.5" /> Approve & Seal SHA-256
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <AttachmentList
                  targetType="decision"
                  targetId={d.id}
                  attachments={attachments}
                  onAttachFile={onAttachFile}
                />
              </div>
            );
          })}
        </div>

        <form onSubmit={addDecision} className="pt-3 border-t border-stone-200 flex gap-2 text-xs">
          <input
            type="text"
            value={decTitle}
            onChange={(e) => setDecTitle(e.target.value)}
            placeholder="New decision title..."
            className="flex-1 px-2.5 py-1.5 rounded border border-stone-300"
          />
          <input
            type="text"
            value={decReq}
            onChange={(e) => setDecReq(e.target.value)}
            placeholder="Decision required..."
            className="flex-1 px-2.5 py-1.5 rounded border border-stone-300"
          />
          <button
            type="submit"
            disabled={!decTitle.trim()}
            className="px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
          >
            Create Decision
          </button>
        </form>
      </section>
    </div>
  );
}
