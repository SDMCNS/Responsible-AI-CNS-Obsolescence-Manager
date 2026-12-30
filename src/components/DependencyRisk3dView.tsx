import { useMemo, useState } from "react";
import { Network, Search } from "lucide-react";
import type {
  AssetDependency,
  CnsAsset,
  CnsDomainDef,
  CnsLocation,
  ObsolescenceAssessment,
} from "../types/cns";
import { HelpTip } from "./shared/HelpTip";

interface DependencyRisk3dViewProps {
  cnsDomains?: CnsDomainDef[];
  assets: CnsAsset[];
  locations: CnsLocation[];
  dependencies: AssetDependency[];
  assessments: ObsolescenceAssessment[];
}

type GroupByMode = "domain" | "location" | "risk";

function getExposureTier(
  a: CnsAsset,
  ass?: ObsolescenceAssessment,
): "Critical" | "High" | "Moderate" | "Low" {
  if (
    ass?.exposureLevel === "Critical" ||
    a.lifecycleStatus.includes("No viable") ||
    a.lifecycleStatus.includes("unmaintainable")
  ) {
    return "Critical";
  }
  if (
    ass?.exposureLevel === "High" ||
    a.lifecycleStatus.includes("End of support") ||
    a.lifecycleStatus.includes("Unsupported but")
  ) {
    return "High";
  }
  if (
    ass?.exposureLevel === "Moderate" ||
    a.lifecycleStatus.includes("at risk") ||
    a.lifecycleStatus.includes("End of sale")
  ) {
    return "Moderate";
  }
  return "Low";
}

export function DependencyRisk3dView({
  cnsDomains = [],
  assets,
  locations,
  dependencies,
  assessments,
}: DependencyRisk3dViewProps) {
  const [groupBy, setGroupBy] = useState<GroupByMode>("domain");
  const [domainFilter, setDomainFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [riskFilter, setRiskFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [includeSubParts, setIncludeSubParts] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const assessmentByAsset = useMemo(() => {
    const byKey = new Map<string, ObsolescenceAssessment>();
    for (const a of assessments) {
      if (a.equipmentTypeId && !byKey.has(a.equipmentTypeId)) byKey.set(a.equipmentTypeId, a);
      if (!byKey.has(a.assetId)) byKey.set(a.assetId, a);
    }
    const map = new Map<string, ObsolescenceAssessment>();
    for (const asset of assets) {
      const hit = (asset.equipmentTypeId ? byKey.get(asset.equipmentTypeId) : undefined) ?? byKey.get(asset.id);
      if (hit) map.set(asset.id, hit);
    }
    return map;
  }, [assessments, assets]);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      if (!includeSubParts && a.parentId) return false;
      if (domainFilter !== "All" && a.cnsDomain !== domainFilter) return false;
      if (locationFilter !== "All") {
        const hasLoc = (a.locationIds ?? []).includes(locationFilter);
        if (!hasLoc) return false;
      }
      const tier = getExposureTier(a, assessmentByAsset.get(a.id));
      if (riskFilter !== "All" && tier !== riskFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !a.code.toLowerCase().includes(q) &&
          !a.name.toLowerCase().includes(q) &&
          !a.manufacturer.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    assets,
    includeSubParts,
    domainFilter,
    locationFilter,
    riskFilter,
    search,
    assessmentByAsset,
  ]);

  const grouped = useMemo(() => {
    const map = new Map<string, CnsAsset[]>();
    for (const a of filteredAssets) {
      let key = a.cnsDomain;
      if (groupBy === "location") {
        const loc = locations.find((l) => l.id === a.locationIds?.[0]);
        key = loc ? `${loc.locationType}: ${loc.code} — ${loc.name}` : a.location || "Unassigned";
      } else if (groupBy === "risk") {
        key = `${getExposureTier(a, assessmentByAsset.get(a.id))} Exposure`;
      }
      const list = map.get(key) ?? [];
      list.push(a);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filteredAssets, groupBy, locations, assessmentByAsset]);

  const selectedAsset = assets.find((a) => a.id === selectedId) ?? null;
  const selectedAss = selectedAsset ? assessmentByAsset.get(selectedAsset.id) : undefined;
  const connectedDeps = selectedAsset
    ? dependencies.filter(
        (d) =>
          d.sourceAssetId === selectedAsset.id || d.targetAssetId === selectedAsset.id,
      )
    : [];
  const connectedIds = new Set<string>(
    connectedDeps.flatMap((d) => [d.sourceAssetId, d.targetAssetId]),
  );

  const uniqueDomains =
    cnsDomains.length > 0
      ? cnsDomains.map((d) => d.name)
      : Array.from(new Set(assets.map((a) => a.cnsDomain)));

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Network className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-stone-900">
              Dependency & Risk Map ({filteredAssets.length} of {assets.length} assets)
            </h2>
            <HelpTip text="Filter by Domain, Location, or Risk level. Click any asset card to highlight its confirmed dependencies and sub-parts." />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-stone-500 font-medium">Group by:</span>
            {(
              [
                ["domain", "CNS Domain"],
                ["location", "Location"],
                ["risk", "Risk Level"],
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => setGroupBy(m)}
                className={`px-2.5 py-1 rounded-md font-medium border ${
                  groupBy === m
                    ? "bg-stone-900 text-white border-stone-900"
                    : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Filters */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by code, name, vendor..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded border border-stone-300"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
          >
            <option value="All">All Domains</option>
            {uniqueDomains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
          >
            <option value="All">All Locations ({locations.length})</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} — {l.name}
              </option>
            ))}
          </select>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
          >
            <option value="All">All Risk Levels</option>
            <option value="Critical">Critical Exposure</option>
            <option value="High">High Exposure</option>
            <option value="Moderate">Moderate Exposure</option>
            <option value="Low">Low Exposure</option>
          </select>
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSubParts}
              onChange={(e) => setIncludeSubParts(e.target.checked)}
            />
            <span>Show Sub-Parts</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-3 max-h-[580px] overflow-y-auto pr-1">
          {grouped.length === 0 ? (
            <div className="bg-white border border-dashed border-stone-300 rounded-xl p-8 text-center text-xs text-stone-500">
              No assets match the current filters.
            </div>
          ) : (
            grouped.map(([groupName, list]) => (
              <section
                key={groupName}
                className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                  <h3 className="text-xs font-bold text-stone-800">{groupName}</h3>
                  <span className="text-[10px] font-semibold text-stone-500">
                    {list.length} asset{list.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {list.map((a) => {
                    const ass = assessmentByAsset.get(a.id);
                    const tier = getExposureTier(a, ass);
                    const isSel = selectedId === a.id;
                    const isConn = selectedId !== null && connectedIds.has(a.id) && !isSel;
                    const depCount = dependencies.filter(
                      (d) => d.sourceAssetId === a.id || d.targetAssetId === a.id,
                    ).length;

                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setSelectedId(isSel ? null : a.id)}
                        className={`text-left p-2.5 rounded-lg border text-xs transition-all ${
                          isSel
                            ? "border-stone-900 ring-2 ring-amber-400 bg-amber-50/40"
                            : isConn
                              ? "border-amber-400 bg-amber-50/30"
                              : "border-stone-200 bg-stone-50/60 hover:border-stone-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono font-bold text-stone-900">{a.code}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              tier === "Critical"
                                ? "bg-rose-100 text-rose-800"
                                : tier === "High"
                                  ? "bg-amber-100 text-amber-900"
                                  : tier === "Moderate"
                                    ? "bg-yellow-100 text-yellow-900"
                                    : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {tier}
                            {ass ? ` · R=${ass.rIndex}` : ""}
                          </span>
                        </div>
                        <div className="font-medium text-stone-800 truncate mt-0.5">
                          {a.name}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-stone-500 mt-1">
                          <span className="truncate">{a.lifecycleStatus}</span>
                          {depCount > 0 && (
                            <span className="font-semibold text-amber-800 shrink-0 ml-1">
                              {depCount} link{depCount === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-xl p-4 space-y-3 text-xs h-fit">
          <h3 className="font-bold text-stone-900 border-b border-stone-200 pb-2">
            Asset & Dependency Inspector
          </h3>
          {!selectedAsset ? (
            <p className="text-stone-500">
              Select any asset card on the left to inspect its risk score, locations, sub-parts,
              and upstream/downstream dependencies.
            </p>
          ) : (
            <div className="space-y-2.5">
              <div>
                <div className="font-mono font-bold text-amber-800">{selectedAsset.code}</div>
                <div className="font-bold text-stone-900 text-sm">{selectedAsset.name}</div>
              </div>
              <div className="text-[11px] text-stone-700 space-y-1 bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                <div>
                  <strong>Domain:</strong> {selectedAsset.cnsDomain}
                </div>
                <div>
                  <strong>Vendor / Model:</strong> {selectedAsset.manufacturer}{" "}
                  {selectedAsset.model}
                </div>
                <div>
                  <strong>Lifecycle:</strong> {selectedAsset.lifecycleStatus}
                </div>
                <div>
                  <strong>Locations:</strong>{" "}
                  {(selectedAsset.locationIds ?? [])
                    .map((id) => locations.find((l) => l.id === id)?.code ?? id)
                    .join(", ") || selectedAsset.location || "—"}
                </div>
                {selectedAss && (
                  <div>
                    <strong>Assessment:</strong> {selectedAss.exposureLevel} · R ={" "}
                    {selectedAss.rIndex} ({selectedAss.interventionHorizon})
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-stone-800">
                  Sub-Parts ({assets.filter((x) => x.parentId === selectedAsset.id).length})
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1">
                  {assets
                    .filter((x) => x.parentId === selectedAsset.id)
                    .map((sub) => (
                      <div
                        key={sub.id}
                        className="px-2 py-1 rounded bg-stone-50 border border-stone-200 text-[11px] flex justify-between"
                      >
                        <span className="font-mono">{sub.code}</span>
                        <span className="text-stone-600 truncate ml-2">{sub.name}</span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-stone-800">
                  Confirmed Dependencies ({connectedDeps.length})
                </div>
                {connectedDeps.length === 0 ? (
                  <p className="text-[11px] text-stone-400">No direct dependencies.</p>
                ) : (
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {connectedDeps.map((d) => {
                      const isSource = d.sourceAssetId === selectedAsset.id;
                      const otherId = isSource ? d.targetAssetId : d.sourceAssetId;
                      const other = assets.find((x) => x.id === otherId);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedId(otherId)}
                          className="w-full text-left px-2 py-1.5 rounded bg-amber-50/70 border border-amber-200 hover:bg-amber-100 text-[11px]"
                        >
                          <span className="text-stone-600">
                            {isSource ? d.relationshipType : `← ${d.relationshipType} by`}
                          </span>{" "}
                          <strong className="text-stone-900">{other?.code ?? otherId}</strong>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
