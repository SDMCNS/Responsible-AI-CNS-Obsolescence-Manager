import { useState } from "react";
import { CheckSquare, Plus } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import type {
  ActionAssetDeployment,
  CnsAsset,
  EquipmentType,
  InterventionAction,
} from "../types/cns";
import { HelpTip } from "./shared/HelpTip";

interface ActionsViewProps {
  equipmentTypes: EquipmentType[];
  assets: CnsAsset[];
  actions: InterventionAction[];
  onUpsertAction: (a: InterventionAction) => Promise<void>;
}

const ACTION_STATUSES = [
  "Not started",
  "Planned",
  "In progress",
  "Blocked",
  "Awaiting verification",
  "Completed",
];

const DEPLOYMENT_STATUSES = [
  "Pending",
  "In Progress",
  "Deployed & Verified",
  "Not Applicable",
];

export function ActionsView({
  equipmentTypes,
  assets,
  actions,
  onUpsertAction,
}: ActionsViewProps) {
  const [selectedEqIds, setSelectedEqIds] = useState<string[]>([]);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [desc, setDesc] = useState("");
  const [person, setPerson] = useState("CNS Engineering");
  const [due, setDue] = useState("2027-06-30");
  const [budget, setBudget] = useState(50);
  const [verifDrafts, setVerifDrafts] = useState<Record<string, string>>({});
  const [depDrafts, setDepDrafts] = useState<Record<string, ActionAssetDeployment>>({});

  const toggleEq = (eqId: string) => {
    const nextEq = selectedEqIds.includes(eqId)
      ? selectedEqIds.filter((x) => x !== eqId)
      : [...selectedEqIds, eqId];
    setSelectedEqIds(nextEq);
    const matchingAssets = assets
      .filter((a) => a.equipmentTypeId && nextEq.includes(a.equipmentTypeId))
      .map((a) => a.id);
    setSelectedAssetIds(matchingAssets);
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) return;
    const actionId = uuidv4();
    const deployments: ActionAssetDeployment[] = selectedAssetIds.map((aid) => ({
      id: uuidv4(),
      actionId,
      assetId: aid,
      status: "Pending",
      verifiedBy: "",
      verifiedAt: null,
      verificationEvidence: "",
    }));
    await onUpsertAction({
      id: actionId,
      decisionId: null,
      assetId: selectedAssetIds[0] ?? null,
      equipmentTypeIds: selectedEqIds,
      deployments,
      description: desc.trim(),
      responsiblePerson: person.trim(),
      dueDate: due,
      budgetK: budget,
      status: "Planned",
      verificationEvidence: "",
      createdAt: new Date().toISOString(),
    });
    setDesc("");
    setSelectedEqIds([]);
    setSelectedAssetIds([]);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-amber-600" />
            Intervention Actions & Verification ({actions.length})
          </h2>
          <HelpTip
            align="right"
            text="Verification evidence is required before an action can be marked Completed, and completing an action triggers a post-intervention residual exposure review."
          />
        </div>

        <div className="space-y-2.5">
          {actions.map((a) => {
            const linkedEqs = equipmentTypes.filter((eq) =>
              (a.equipmentTypeIds ?? []).includes(eq.id)
            );
            const verifVal = verifDrafts[a.id] ?? a.verificationEvidence;
            const deployments = a.deployments ?? [];
            const applicableDeps = deployments.filter((d) => d.status !== "Not Applicable");
            const verifiedCount = applicableDeps.filter(
              (d) => d.status === "Deployed & Verified"
            ).length;
            return (
              <div
                key={a.id}
                className="p-3.5 rounded-lg border border-stone-200 bg-stone-50 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="space-y-1">
                    <div className="font-semibold text-stone-900 flex items-center gap-1.5 flex-wrap">
                      <span>{a.description}</span>
                      {linkedEqs.map((eq) => (
                        <span
                          key={eq.id}
                          className="px-1.5 py-0.5 rounded bg-stone-800 text-white font-mono text-[10px]"
                        >
                          {eq.code}
                        </span>
                      ))}
                      {applicableDeps.length > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            verifiedCount === applicableDeps.length
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {verifiedCount}/{applicableDeps.length} Deployed & Verified
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Owner: {a.responsiblePerson} · Due: {a.dueDate || "TBD"} · Budget: €
                      {a.budgetK}k
                    </div>
                  </div>

                  <select
                    value={a.status}
                    onChange={(e) =>
                      onUpsertAction({
                        ...a,
                        verificationEvidence: verifVal,
                        status: e.target.value,
                      })
                    }
                    className="px-2.5 py-1 rounded border border-stone-300 bg-white font-medium"
                  >
                    {ACTION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {deployments.length > 0 && (
                  <div className="bg-white border border-stone-200 rounded-lg p-2.5 space-y-1.5">
                    <div className="text-[11px] font-semibold text-stone-700">
                      Per-Instance Deployment Verification (required for each impacted asset):
                    </div>
                    {deployments.map((dep) => {
                      const d = depDrafts[dep.id] ?? dep;
                      const assetObj = assets.find((x) => x.id === dep.assetId);
                      return (
                        <div
                          key={dep.id}
                          className="grid grid-cols-1 md:grid-cols-12 gap-1.5 items-center text-[11px] p-1.5 rounded bg-stone-50 border border-stone-200"
                        >
                          <div className="md:col-span-3 font-medium text-stone-800 truncate">
                            <span className="font-mono font-bold">
                              {assetObj?.code ?? dep.assetId}
                            </span>{" "}
                            {assetObj?.location ? `(${assetObj.location})` : ""}
                          </div>
                          <select
                            value={d.status}
                            onChange={(e) =>
                              setDepDrafts({
                                ...depDrafts,
                                [dep.id]: { ...d, status: e.target.value },
                              })
                            }
                            className="md:col-span-2 px-1.5 py-1 rounded border border-stone-300 bg-white"
                          >
                            {DEPLOYMENT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={d.verifiedBy}
                            onChange={(e) =>
                              setDepDrafts({
                                ...depDrafts,
                                [dep.id]: { ...d, verifiedBy: e.target.value },
                              })
                            }
                            placeholder="Verified by..."
                            className="md:col-span-2 px-2 py-1 rounded border border-stone-300 bg-white"
                          />
                          <input
                            type="text"
                            value={d.verificationEvidence}
                            onChange={(e) =>
                              setDepDrafts({
                                ...depDrafts,
                                [dep.id]: { ...d, verificationEvidence: e.target.value },
                              })
                            }
                            placeholder="Site acceptance / deployment evidence..."
                            className="md:col-span-4 px-2 py-1 rounded border border-stone-300 bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextDep: ActionAssetDeployment = {
                                ...d,
                                verifiedAt:
                                  d.status === "Deployed & Verified"
                                    ? d.verifiedAt || new Date().toISOString()
                                    : null,
                              };
                              const nextDeployments = deployments.map((x) =>
                                x.id === dep.id ? nextDep : x
                              );
                              onUpsertAction({ ...a, deployments: nextDeployments });
                            }}
                            className="md:col-span-1 px-2 py-1 rounded bg-stone-900 text-white font-medium hover:bg-stone-800"
                          >
                            Save
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={verifVal}
                    onChange={(e) =>
                      setVerifDrafts({ ...verifDrafts, [a.id]: e.target.value })
                    }
                    placeholder="Overall remedial plan verification evidence (required before Completed)..."
                    className="flex-1 px-2.5 py-1 rounded border border-stone-300 bg-white text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpsertAction({ ...a, verificationEvidence: verifVal })
                    }
                    className="px-2.5 py-1 rounded border border-stone-300 bg-white text-[11px] font-medium hover:bg-stone-100"
                  >
                    Save Evidence
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={add} className="pt-3 border-t border-stone-200 space-y-2.5 text-xs">
          <div className="text-[11px] font-semibold text-stone-700">
            Create Remedial Plan Action (select Equipment Type(s) & impacted deployed instances):
          </div>
          <div className="flex flex-wrap gap-1.5 p-2 rounded border border-stone-200 bg-stone-50 max-h-20 overflow-y-auto">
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
                    onChange={() => toggleEq(eq.id)}
                  />
                  {eq.code} — {eq.name}
                </label>
              );
            })}
          </div>
          {assets.length > 0 && (
            <div className="flex flex-wrap gap-1.5 p-2 rounded border border-stone-200 bg-stone-50 max-h-20 overflow-y-auto">
              {assets
                .filter(
                  (a) =>
                    selectedEqIds.length === 0 ||
                    (a.equipmentTypeId && selectedEqIds.includes(a.equipmentTypeId))
                )
                .map((a) => {
                  const checked = selectedAssetIds.includes(a.id);
                  return (
                    <label
                      key={a.id}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
                        checked
                          ? "bg-emerald-100 border-emerald-400 text-emerald-950 font-semibold"
                          : "bg-white border-stone-200 text-stone-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedAssetIds(
                            checked
                              ? selectedAssetIds.filter((x) => x !== a.id)
                              : [...selectedAssetIds, a.id]
                          )
                        }
                      />
                      {a.code}
                    </label>
                  );
                })}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Remedial action description..."
              className="md:col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
            />
            <input
              type="text"
              value={person}
              onChange={(e) => setPerson(e.target.value)}
              placeholder="Responsible..."
              className="px-2.5 py-1.5 rounded border border-stone-300"
            />
            <button
              type="submit"
              disabled={!desc.trim()}
              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Add Action
            </button>
          </div>
          <div className="flex gap-3 text-[11px] text-stone-500">
            <label className="flex items-center gap-1">
              Due Date:
              <input
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                className="px-2 py-0.5 rounded border border-stone-300"
              />
            </label>
            <label className="flex items-center gap-1">
              Budget (€k):
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-20 px-2 py-0.5 rounded border border-stone-300"
              />
            </label>
          </div>
        </form>
      </section>
    </div>
  );
}
