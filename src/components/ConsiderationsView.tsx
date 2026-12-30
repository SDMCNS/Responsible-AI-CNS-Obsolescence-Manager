import { useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import type { CnsAsset, ConsiderationItem, EquipmentType } from "../types/cns";

interface ConsiderationsViewProps {
  equipmentTypes: EquipmentType[];
  assets: CnsAsset[];
  considerations: ConsiderationItem[];
  onUpsertConsideration: (item: ConsiderationItem) => Promise<void>;
}

const CONSIDERATION_TYPES = [
  "Established issue",
  "Potential issue",
  "Uncertainty",
  "Assumption",
  "Dependency",
  "Constraint",
  "Opportunity",
  "Regulatory question",
];

const CONSIDERATION_DOMAINS = [
  "Safety",
  "Operational continuity",
  "Maintainability",
  "Technical resilience",
  "Cybersecurity",
  "Regulatory conformity",
  "Design authority",
  "Supplier dependency",
  "Financial exposure",
];

export function ConsiderationsView({
  equipmentTypes,
  assets,
  considerations,
  onUpsertConsideration,
}: ConsiderationsViewProps) {
  const [selectedEqIds, setSelectedEqIds] = useState<string[]>([]);
  const [domain, setDomain] = useState(CONSIDERATION_DOMAINS[0]);
  const [cType, setCType] = useState(CONSIDERATION_TYPES[0]);
  const [desc, setDesc] = useState("");
  const [consequence, setConsequence] = useState("");
  const [controls, setControls] = useState("");
  const [owner, setOwner] = useState("CNS Engineer");

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) return;
    await onUpsertConsideration({
      id: uuidv4(),
      assetId: null,
      equipmentTypeIds: selectedEqIds,
      domain,
      considerationType: cType,
      description: desc.trim(),
      consequence: consequence.trim(),
      controls: controls.trim(),
      owner: owner.trim(),
      status: "Open",
      createdAt: new Date().toISOString(),
    });
    setDesc("");
    setConsequence("");
    setControls("");
    setSelectedEqIds([]);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          Considerations, Assumptions & Uncertainties ({considerations.length})
        </h2>
        <div className="space-y-2.5">
          {considerations.map((c) => {
            const linkedEqs = equipmentTypes.filter((eq) =>
              (c.equipmentTypeIds ?? []).includes(eq.id)
            );
            const impactedCount = assets.filter((a) =>
              a.equipmentTypeId && (c.equipmentTypeIds ?? []).includes(a.equipmentTypeId)
            ).length;
            const legacyAssetCode = assets.find((a) => a.id === c.assetId)?.code;
            return (
              <div
                key={c.id}
                className="p-3.5 rounded-lg border border-stone-200 bg-stone-50 text-xs space-y-1"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                    {c.considerationType}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-800 text-[10px]">
                    {c.domain}
                  </span>
                  {linkedEqs.map((eq) => (
                    <span
                      key={eq.id}
                      className="px-2 py-0.5 rounded bg-stone-800 text-white font-mono text-[10px]"
                    >
                      {eq.code} ({eq.name})
                    </span>
                  ))}
                  {impactedCount > 0 && (
                    <span className="text-[10px] text-stone-500">
                      Covers {impactedCount} deployed asset{impactedCount === 1 ? "" : "s"}
                    </span>
                  )}
                  {legacyAssetCode && linkedEqs.length === 0 && (
                    <span className="font-mono text-[10px] font-semibold text-stone-600">
                      {legacyAssetCode}
                    </span>
                  )}
                  <span className="ml-auto text-[10px] font-semibold text-stone-600">
                    {c.status} · {c.owner}
                  </span>
                </div>
                <p className="font-semibold text-stone-900">{c.description}</p>
                {c.consequence && (
                  <p className="text-stone-600">
                    <strong>Potential consequence:</strong> {c.consequence}
                  </p>
                )}
                {c.controls && (
                  <p className="text-stone-600">
                    <strong>Controls / next steps:</strong> {c.controls}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <form
        onSubmit={add}
        className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5 text-xs"
      >
        <h3 className="font-bold text-stone-900">Record Consideration / Assumption / Uncertainty</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <select
            value={cType}
            onChange={(e) => setCType(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
          >
            {CONSIDERATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
          >
            {CONSIDERATION_DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-stone-600">
            Shared Equipment Types (select 1 or more, or leave empty for portfolio-wide):
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded border border-stone-200 bg-stone-50">
            {equipmentTypes.map((eq) => {
              const checked = selectedEqIds.includes(eq.id);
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
                    onChange={() =>
                      setSelectedEqIds(
                        checked
                          ? selectedEqIds.filter((x) => x !== eq.id)
                          : [...selectedEqIds, eq.id]
                      )
                    }
                  />
                  {eq.code} — {eq.name}
                </label>
              );
            })}
          </div>
        </div>
        <input
          type="text"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Description..."
          className="w-full px-2.5 py-1.5 rounded border border-stone-300"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input
            type="text"
            value={consequence}
            onChange={(e) => setConsequence(e.target.value)}
            placeholder="Potential consequence..."
            className="px-2.5 py-1.5 rounded border border-stone-300"
          />
          <input
            type="text"
            value={controls}
            onChange={(e) => setControls(e.target.value)}
            placeholder="Existing controls..."
            className="px-2.5 py-1.5 rounded border border-stone-300"
          />
          <input
            type="text"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            placeholder="Owner..."
            className="px-2.5 py-1.5 rounded border border-stone-300"
          />
        </div>
        <button
          type="submit"
          disabled={!desc.trim()}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" /> Add Consideration
        </button>
      </form>
    </div>
  );
}
