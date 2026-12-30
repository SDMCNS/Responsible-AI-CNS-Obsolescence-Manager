import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Edit3,
  GitFork,
  Layers,
  ListTree,
  MapPin,
  Plus,
  Table,
  Trash2,
  X,
} from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { LIFECYCLE_STATUSES } from "../data/frameworksAndRegs";
import type {
  AssetDependency,
  AttachedFile,
  CnsAsset,
  CnsDomainDef,
  CnsLocation,
  EquipmentType,
  OrphanReviewItem,
} from "../types/cns";
import { AttachmentList } from "./shared/AttachmentList";
import { HelpTip } from "./shared/HelpTip";

interface PortfolioViewProps {
  cnsDomains: CnsDomainDef[];
  locations: CnsLocation[];
  equipmentTypes: EquipmentType[];
  assets: CnsAsset[];
  orphanQueue: OrphanReviewItem[];
  dependencies: AssetDependency[];
  attachments: AttachedFile[];
  onUpsertDomain: (d: CnsDomainDef) => Promise<void>;
  onDeleteDomain: (id: string) => Promise<void>;
  onUpsertLocation: (l: CnsLocation) => Promise<void>;
  onDeleteLocation: (id: string) => Promise<void>;
  onUpsertEquipmentType: (eq: EquipmentType) => Promise<void>;
  onDeleteEquipmentType: (id: string) => Promise<void>;
  onUpsertAsset: (item: CnsAsset) => Promise<void>;
  onDeleteAsset: (id: string) => Promise<void>;
  onResolveOrphan: (id: string) => Promise<void>;
  onUpsertDependency: (item: AssetDependency) => Promise<void>;
  onAttachFile: (targetType: string, targetId: string, sourcePath: string) => Promise<void>;
}

export function PortfolioView({
  cnsDomains,
  locations,
  equipmentTypes,
  assets,
  orphanQueue,
  dependencies,
  attachments,
  onUpsertDomain,
  onDeleteDomain,
  onUpsertLocation,
  onDeleteLocation,
  onUpsertEquipmentType,
  onDeleteEquipmentType,
  onUpsertAsset,
  onDeleteAsset,
  onResolveOrphan,
  onUpsertDependency,
  onAttachFile,
}: PortfolioViewProps) {
  const [subTab, setSubTab] = useState<"assets" | "equipment_types" | "domains_locations">("assets");
  const [viewMode, setViewMode] = useState<"table" | "tree">("table");
  const [domainFilter, setDomainFilter] = useState<string>("All");
  const [editingAsset, setEditingAsset] = useState<CnsAsset | null>(null);
  const [editingDomain, setEditingDomain] = useState<CnsDomainDef | null>(null);
  const [editingLocation, setEditingLocation] = useState<CnsLocation | null>(null);

  // New Asset state
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [domain, setDomain] = useState<string>(cnsDomains[0]?.name ?? "Air-Ground Comms");
  const [level, setLevel] = useState("Equipment System");
  const [parentId, setParentId] = useState("");
  const [selectedLocIds, setSelectedLocIds] = useState<string[]>([]);
  const [criticality, setCriticality] = useState("Safety-Critical");
  const [lifecycle, setLifecycle] = useState<string>(LIFECYCLE_STATUSES[0]);
  const [manufacturer, setManufacturer] = useState("");
  const [designAuth, setDesignAuth] = useState("");
  const [eqTypeId, setEqTypeId] = useState("");
  const [eqCode, setEqCode] = useState("");
  const [eqName, setEqName] = useState("");
  const [eqMfg, setEqMfg] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqDomain, setEqDomain] = useState<string>(cnsDomains[0]?.name ?? "Surveillance");
  const [eqLifecycle, setEqLifecycle] = useState<string>(LIFECYCLE_STATUSES[0]);

  // Dependency state
  const [depSource, setDepSource] = useState("");
  const [depTarget, setDepTarget] = useState("");
  const [depType, setDepType] = useState("Depends on");
  const [depNotes, setDepNotes] = useState("");

  // New Domain state
  const [domName, setDomName] = useState("");
  const [domGroup, setDomGroup] = useState("Communication");
  const [domDesc, setDomDesc] = useState("");

  // New Location state
  const [locCode, setLocCode] = useState("");
  const [locName, setLocName] = useState("");
  const [locType, setLocType] = useState("Control Centre");
  const [locRegion, setLocRegion] = useState("Syldavia");
  const [locLat, setLocLat] = useState("");
  const [locLon, setLocLon] = useState("");
  const [locAlt, setLocAlt] = useState("");

  const pendingOrphans = orphanQueue.filter((o) => o.status === "Pending Review");

  const incomingCounts = new Map<string, string[]>();
  for (const d of dependencies) {
    const list = incomingCounts.get(d.targetAssetId) ?? [];
    const src = assets.find((a) => a.id === d.sourceAssetId);
    if (src) list.push(src.code);
    incomingCounts.set(d.targetAssetId, list);
  }
  const commonModes = Array.from(incomingCounts.entries())
    .filter(([, srcs]) => srcs.length >= 2)
    .map(([targetId, srcs]) => ({
      target: assets.find((a) => a.id === targetId),
      sources: srcs,
    }))
    .filter((x) => x.target);

  const filtered =
    domainFilter === "All"
      ? assets
      : assets.filter((a) => a.cnsDomain === domainFilter);

  const locNamesFor = (a: CnsAsset) => {
    if (a.locationIds && a.locationIds.length > 0) {
      return a.locationIds
        .map((id) => locations.find((l) => l.id === id)?.code ?? id)
        .join(", ");
    }
    return a.location || "—";
  };

  const addAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    const now = new Date().toISOString();
    const locLabel = selectedLocIds
      .map((id) => locations.find((l) => l.id === id)?.code ?? "")
      .filter(Boolean)
      .join(", ");
    await onUpsertAsset({
      id: uuidv4(),
      code: code.trim(),
      name: name.trim(),
      description: "",
      hierarchyLevel: level,
      cnsDomain: domain,
      equipmentTypeId: eqTypeId || null,
      parentId: parentId || null,
      locationIds: selectedLocIds,
      location: locLabel,
      operationalFunction: "",
      manufacturer: manufacturer.trim(),
      model: "",
      hardwareRev: "",
      softwareVersion: "",
      operationalCriticality: criticality,
      redundancy: "",
      degradedMode: "",
      operationalOwner: "Operations",
      engineeringOwner: "CNS Engineering",
      conformityRoute: "",
      certificateRef: "",
      designAuthority: designAuth.trim(),
      lifecycleStatus: lifecycle,
      endOfSaleDate: "",
      endOfSupportDate: "",
      sparesStatus: "",
      repairStatus: "",
      leadTimeMonths: 12,
      createdAt: now,
      updatedAt: now,
    });
    setCode("");
    setName("");
    setParentId("");
    setSelectedLocIds([]);
    setManufacturer("");
    setDesignAuth("");
  };

  const addDep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depSource || !depTarget || depSource === depTarget) return;
    await onUpsertDependency({
      id: uuidv4(),
      sourceAssetId: depSource,
      targetAssetId: depTarget,
      relationshipType: depType,
      confirmedBy: "CNS Engineering",
      notes: depNotes.trim(),
      createdAt: new Date().toISOString(),
    });
    setDepNotes("");
  };

  const addDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domName.trim()) return;
    await onUpsertDomain({
      id: uuidv4(),
      name: domName.trim(),
      parentGroup: domGroup,
      description: domDesc.trim(),
      createdAt: new Date().toISOString(),
    });
    setDomName("");
    setDomDesc("");
  };

  const addLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locCode.trim() || !locName.trim()) return;
    await onUpsertLocation({
      id: uuidv4(),
      code: locCode.trim(),
      name: locName.trim(),
      locationType: locType,
      region: locRegion.trim(),
      latitude: locLat.trim() ? Number(locLat) : null,
      longitude: locLon.trim() ? Number(locLon) : null,
      altitudeM: locAlt.trim() ? Number(locAlt) : null,
      notes: "",
      createdAt: new Date().toISOString(),
    });
    setLocCode("");
    setLocName("");
    setLocLat("");
    setLocLon("");
    setLocAlt("");
  };

  const renderTreeNodes = (parent: string | null, depth: number) => {
    const nodes = filtered.filter((a) => (a.parentId ?? null) === parent);
    return nodes.map((node) => (
      <div key={node.id} style={{ marginLeft: depth * 18 }} className="space-y-1">
        <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50 flex items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-mono font-bold text-stone-800 mr-2">{node.code}</span>
            <span className="font-semibold text-stone-900">{node.name}</span>
            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">
              {node.hierarchyLevel}
            </span>
            <span className="ml-2 text-[10px] text-stone-500">[{locNamesFor(node)}]</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-stone-600">{node.lifecycleStatus}</span>
            <button
              type="button"
              onClick={() => setEditingAsset(node)}
              className="p-1 text-stone-500 hover:text-amber-700"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        {renderTreeNodes(node.id, depth + 1)}
      </div>
    ));
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      {pendingOrphans.length > 0 && (
        <section className="p-4 rounded-xl border border-amber-300 bg-amber-50/80 space-y-2">
          <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            Orphaned Equipment Review Queue ({pendingOrphans.length})
          </div>
          <div className="space-y-1.5">
            {pendingOrphans.map((item) => {
              const asset = assets.find((a) => a.id === item.assetId);
              if (!asset) return null;
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg bg-white border border-amber-200 flex items-center justify-between gap-3 text-xs flex-wrap"
                >
                  <div>
                    <span className="font-mono font-bold text-stone-900 mr-2">{asset.code}</span>
                    <span className="font-semibold text-stone-800">{asset.name}</span>
                    <span className="ml-2 text-[11px] text-amber-900">({item.reason})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingAsset(asset)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-900 text-white text-[11px] font-medium"
                    >
                      <Edit3 className="w-3 h-3" /> Edit / Reassign
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveOrphan(item.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-medium"
                    >
                      <Check className="w-3 h-3" /> Resolved
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAsset(asset.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 text-rose-700 text-[11px] hover:bg-rose-50"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSubTab("assets")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium ${
              subTab === "assets" ? "bg-stone-900 text-white" : "text-stone-600"
            }`}
          >
            <GitFork className="w-3.5 h-3.5" /> Assets & Dependencies ({assets.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("equipment_types")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium ${
              subTab === "equipment_types" ? "bg-stone-900 text-white" : "text-stone-600"
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Equipment Types ({equipmentTypes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("domains_locations")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium ${
              subTab === "domains_locations" ? "bg-stone-900 text-white" : "text-stone-600"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" /> Domains ({cnsDomains.length}) & Locations (
            {locations.length})
          </button>
        </div>
      </div>

      {subTab === "equipment_types" ? (
        <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              Equipment Types ({equipmentTypes.length}) — Shared Risk & Review Baselines
            </h2>
            <HelpTip
              align="right"
              text="Risks, assessments, and triggered reviews are associated with Equipment Types, while deployed asset instances link to an Equipment Type for rollout & verification tracking."
            />
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {equipmentTypes.map((eq) => {
              const count = assets.filter((a) => a.equipmentTypeId === eq.id).length;
              return (
                <div
                  key={eq.id}
                  className="p-3 rounded-lg border border-stone-200 bg-stone-50 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-stone-900">{eq.code}</span>
                      <span className="font-semibold text-stone-900">{eq.name}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                        {eq.cnsDomain}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-800 text-[10px]">
                        {eq.lifecycleStatus}
                      </span>
                      <span className="text-[10px] text-emerald-800 font-semibold">
                        {count} deployed instance{count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {eq.manufacturer} {eq.model} · DA: {eq.designAuthority || "TBD"} · Route:{" "}
                      {eq.conformityRoute || "TBD"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEquipmentType(eq.id)}
                    className="p-1 text-stone-400 hover:text-rose-600"
                    title="Delete Equipment Type"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!eqCode.trim() || !eqName.trim()) return;
              const now = new Date().toISOString();
              await onUpsertEquipmentType({
                id: uuidv4(),
                code: eqCode.trim(),
                name: eqName.trim(),
                manufacturer: eqMfg.trim(),
                model: eqModel.trim(),
                cnsDomain: eqDomain,
                hardwareRev: "",
                softwareVersion: "",
                designAuthority: "",
                conformityRoute: "",
                lifecycleStatus: eqLifecycle,
                endOfSaleDate: "",
                endOfSupportDate: "",
                sparesStatus: "",
                repairStatus: "",
                leadTimeMonths: 12,
                notes: "",
                createdAt: now,
                updatedAt: now,
              });
              setEqCode("");
              setEqName("");
              setEqMfg("");
              setEqModel("");
            }}
            className="pt-3 border-t border-stone-200 grid grid-cols-2 md:grid-cols-6 gap-2"
          >
            <input
              type="text"
              value={eqCode}
              onChange={(e) => setEqCode(e.target.value)}
              placeholder="Code (e.g. EQ-12)"
              className="px-2.5 py-1.5 rounded border border-stone-300"
            />
            <input
              type="text"
              value={eqName}
              onChange={(e) => setEqName(e.target.value)}
              placeholder="Equipment Type Name..."
              className="md:col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
            />
            <input
              type="text"
              value={eqMfg}
              onChange={(e) => setEqMfg(e.target.value)}
              placeholder="Manufacturer"
              className="px-2.5 py-1.5 rounded border border-stone-300"
            />
            <input
              type="text"
              value={eqModel}
              onChange={(e) => setEqModel(e.target.value)}
              placeholder="Model"
              className="px-2.5 py-1.5 rounded border border-stone-300"
            />
            <button
              type="submit"
              disabled={!eqCode.trim() || !eqName.trim()}
              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Add Type
            </button>
            <select
              value={eqDomain}
              onChange={(e) => setEqDomain(e.target.value)}
              className="md:col-span-3 px-2.5 py-1.5 rounded border border-stone-300 bg-white"
            >
              {cnsDomains.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={eqLifecycle}
              onChange={(e) => setEqLifecycle(e.target.value)}
              className="md:col-span-3 px-2.5 py-1.5 rounded border border-stone-300 bg-white"
            >
              {LIFECYCLE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </form>
        </section>
      ) : subTab === "domains_locations" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* CNS Domains */}
          <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 text-xs">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              Defined CNS Domains ({cnsDomains.length})
            </h2>
            <div className="space-y-1.5 max-h-80 overflow-y-auto">
              {cnsDomains.map((d) => (
                <div key={d.id} className="p-2.5 rounded-lg border border-stone-200 bg-stone-50 flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900">{d.name}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                        {d.parentGroup}
                      </span>
                    </div>
                    {d.description && <p className="text-[11px] text-stone-600 mt-0.5">{d.description}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingDomain(d)}
                      className="p-1 text-stone-500 hover:text-amber-700"
                      title="Edit Domain"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDomain(d.id)}
                      className="p-1 text-stone-400 hover:text-rose-600"
                      title="Delete Domain (orphans associated equipment to review queue)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={addDomain} className="pt-3 border-t border-stone-200 space-y-2">
              <h3 className="font-bold text-stone-900">Define New CNS Domain</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={domName}
                  onChange={(e) => setDomName(e.target.value)}
                  placeholder="Domain name (e.g. Datalink / CPDLC)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <select
                  value={domGroup}
                  onChange={(e) => setDomGroup(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option>Communication</option>
                  <option>Navigation</option>
                  <option>Surveillance</option>
                  <option>Supporting Infrastructure</option>
                </select>
              </div>
              <input
                type="text"
                value={domDesc}
                onChange={(e) => setDomDesc(e.target.value)}
                placeholder="Description..."
                className="w-full px-2.5 py-1.5 rounded border border-stone-300"
              />
              <button
                type="submit"
                disabled={!domName.trim()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" /> Add Domain
              </button>
            </form>
          </section>

          {/* Locations */}
          <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 text-xs">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-600" />
              Defined CNS Locations ({locations.length})
            </h2>
            <div className="space-y-1.5 max-h-80 overflow-y-auto">
              {locations.map((l) => (
                <div key={l.id} className="p-2.5 rounded-lg border border-stone-200 bg-stone-50 flex items-center justify-between gap-2">
                  <div>
                    <div>
                      <span className="font-mono font-bold text-stone-900 mr-2">{l.code}</span>
                      <span className="font-semibold text-stone-800">{l.name}</span>
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-stone-200 text-stone-700 text-[10px]">
                        {l.locationType}
                      </span>
                    </div>
                    {(l.latitude !== null || l.longitude !== null || l.altitudeM !== null) && (
                      <div className="text-[10px] font-mono text-stone-500 mt-0.5">
                        Lat: {l.latitude ?? "—"} · Lon: {l.longitude ?? "—"} · Alt:{" "}
                        {l.altitudeM !== null ? `${l.altitudeM}m` : "—"}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingLocation(l)}
                      className="p-1 text-stone-500 hover:text-amber-700"
                      title="Edit Location"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLocation(l.id)}
                      className="p-1 text-stone-400 hover:text-rose-600"
                      title="Delete Location (orphans associated equipment to review queue)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={addLocation} className="pt-3 border-t border-stone-200 space-y-2">
              <h3 className="font-bold text-stone-900">Define New Location</h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={locCode}
                  onChange={(e) => setLocCode(e.target.value)}
                  placeholder="Code (e.g. APT-KLO)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="text"
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="Location name..."
                  className="col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={locType}
                  onChange={(e) => setLocType(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option>Control Centre</option>
                  <option>Airport</option>
                  <option>Radar Site</option>
                  <option>Main A/G Site</option>
                  <option>Fallback A/G Site</option>
                  <option>Adjacent FIR</option>
                  <option>Network Node</option>
                </select>
                <input
                  type="text"
                  value={locRegion}
                  onChange={(e) => setLocRegion(e.target.value)}
                  placeholder="Region / Country"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step="any"
                  value={locLat}
                  onChange={(e) => setLocLat(e.target.value)}
                  placeholder="Lat (optional)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="number"
                  step="any"
                  value={locLon}
                  onChange={(e) => setLocLon(e.target.value)}
                  placeholder="Lon (optional)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="number"
                  step="any"
                  value={locAlt}
                  onChange={(e) => setLocAlt(e.target.value)}
                  placeholder="Alt m (optional)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              <button
                type="submit"
                disabled={!locCode.trim() || !locName.trim()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" /> Add Location
              </button>
            </form>
          </section>
        </div>
      ) : (
        <>
          {commonModes.length > 0 && (
            <section className="p-4 rounded-xl border border-rose-200 bg-rose-50/80 space-y-1.5">
              <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-700" />
                Common-Mode Dependency Exposure Detected ({commonModes.length})
              </div>
              {commonModes.map((cm) => (
                <div key={cm.target!.id} className="text-xs text-rose-950">
                  <strong>
                    {cm.target!.code} ({cm.target!.name})
                  </strong>{" "}
                  [{cm.target!.lifecycleStatus}] is shared by:{" "}
                  <strong>{cm.sources.join(", ")}</strong>
                </div>
              ))}
            </section>
          )}

          <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <GitFork className="w-4 h-4 text-amber-600" />
                CNS Asset Register ({filtered.length})
              </h2>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-md border border-stone-200 bg-stone-100 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                      viewMode === "table" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
                    }`}
                  >
                    <Table className="w-3 h-3" /> Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("tree")}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                      viewMode === "tree" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
                    }`}
                  >
                    <ListTree className="w-3 h-3" /> Hierarchy Tree
                  </button>
                </div>

                <select
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value)}
                  className="px-2.5 py-1 rounded border border-stone-300 bg-white text-xs"
                >
                  <option value="All">All CNS Domains</option>
                  {cnsDomains.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {viewMode === "tree" ? (
              <div className="space-y-3 max-h-[460px] overflow-y-auto">
                {Array.from(new Set(filtered.map((a) => a.cnsDomain))).map((dom) => {
                  const roots = filtered.filter(
                    (a) => a.cnsDomain === dom && !a.parentId,
                  );
                  if (roots.length === 0) return null;
                  return (
                    <div key={dom} className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                        {dom}
                      </div>
                      {roots.map((r) => (
                        <div key={r.id} className="space-y-1">
                          <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="font-mono font-bold text-stone-800 mr-2">
                                {r.code}
                              </span>
                              <span className="font-semibold text-stone-900">{r.name}</span>
                              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">
                                {r.hierarchyLevel}
                              </span>
                              <span className="ml-2 text-[10px] text-stone-500">
                                [{locNamesFor(r)}]
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-stone-600">{r.lifecycleStatus}</span>
                              <button
                                type="button"
                                onClick={() => setEditingAsset(r)}
                                className="p-1 text-stone-500 hover:text-amber-700"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {renderTreeNodes(r.id, 1)}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500 sticky top-0 bg-white">
                      <th className="py-2 pr-3">Code</th>
                      <th className="py-2 pr-3">Asset / System</th>
                      <th className="py-2 pr-3">Domain & Level</th>
                      <th className="py-2 pr-3">Locations</th>
                      <th className="py-2 pr-3">Lifecycle Status</th>
                      <th className="py-2">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filtered.map((a) => (
                      <tr key={a.id} className="hover:bg-stone-50">
                        <td className="py-2 pr-3 font-mono font-semibold text-stone-800">
                          {a.parentId ? `↳ ${a.code}` : a.code}
                        </td>
                        <td className="py-2 pr-3">
                          <div className="font-semibold text-stone-900">{a.name}</div>
                          <div className="text-[11px] text-stone-500">
                            {a.manufacturer} {a.model}
                          </div>
                        </td>
                        <td className="py-2 pr-3 text-stone-600">
                          <div>{a.cnsDomain}</div>
                          <div className="text-[10px] text-stone-400">{a.hierarchyLevel}</div>
                        </td>
                        <td className="py-2 pr-3 text-[11px] text-stone-600 font-mono">
                          {locNamesFor(a)}
                        </td>
                        <td className="py-2 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              a.lifecycleStatus === "Supported"
                                ? "bg-emerald-100 text-emerald-800"
                                : a.lifecycleStatus.includes("Unsupported") ||
                                    a.lifecycleStatus.includes("No viable")
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {a.lifecycleStatus}
                          </span>
                        </td>
                        <td className="py-2">
                          <button
                            type="button"
                            onClick={() => setEditingAsset(a)}
                            className="p-1 text-stone-500 hover:text-amber-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={addAsset}
              className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5 text-xs"
            >
              <h3 className="font-bold text-stone-900">Register CNS Asset or Sub-Part</h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Code (e.g. RAD-10)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Asset name..."
                  className="col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="px-2 py-1.5 rounded border border-stone-300 bg-white"
                >
                  {cnsDomains.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="px-2 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option>Equipment System</option>
                  <option>Equipment Unit</option>
                  <option>Component</option>
                  <option>Software/Firmware</option>
                  <option>External Dependency</option>
                </select>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="px-2 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option value="">Main Asset (No parent)</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      Sub-part of: {a.code}
                    </option>
                  ))}
                </select>
              </div>
              <select
                value={eqTypeId}
                onChange={(e) => setEqTypeId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
              >
                <option value="">Link Equipment Type (Optional)...</option>
                {equipmentTypes.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.code} — {eq.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={criticality}
                  onChange={(e) => setCriticality(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option>Safety-Critical</option>
                  <option>Mission-Critical</option>
                  <option>Operational</option>
                  <option>Supporting</option>
                </select>
                <select
                  value={lifecycle}
                  onChange={(e) => setLifecycle(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                >
                  {LIFECYCLE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  placeholder="Manufacturer"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="text"
                  value={designAuth}
                  onChange={(e) => setDesignAuth(e.target.value)}
                  placeholder="Design Authority / DPO"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              {locations.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-stone-600">
                    Associated Locations (select 1 or more):
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto p-1.5 rounded border border-stone-200 bg-stone-50">
                    {locations.map((l) => {
                      const checked = selectedLocIds.includes(l.id);
                      return (
                        <label
                          key={l.id}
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
                              setSelectedLocIds((prev) =>
                                checked ? prev.filter((x) => x !== l.id) : [...prev, l.id],
                              )
                            }
                          />
                          {l.code}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
              <button
                type="submit"
                disabled={!code.trim() || !name.trim()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" /> Add Asset
              </button>
            </form>

            <form
              onSubmit={addDep}
              className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-stone-900">Confirmed Dependency Mapping</h3>
                <HelpTip
                  align="right"
                  text="Dependencies must be confirmed by engineering. Shared dependencies automatically surface common-mode exposure."
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={depSource}
                  onChange={(e) => setDepSource(e.target.value)}
                  className="px-2 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option value="">Source asset...</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code}
                    </option>
                  ))}
                </select>
                <select
                  value={depType}
                  onChange={(e) => setDepType(e.target.value)}
                  className="px-2 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option>Depends on</option>
                  <option>Shares component with</option>
                  <option>Shares software with</option>
                  <option>Uses common supplier</option>
                  <option>Interfaces with</option>
                  <option>Provides redundancy for</option>
                </select>
                <select
                  value={depTarget}
                  onChange={(e) => setDepTarget(e.target.value)}
                  className="px-2 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option value="">Target asset...</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={depNotes}
                onChange={(e) => setDepNotes(e.target.value)}
                placeholder="Dependency rationale / interface detail..."
                className="w-full px-2.5 py-1.5 rounded border border-stone-300"
              />
              <button
                type="submit"
                disabled={!depSource || !depTarget || depSource === depTarget}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" /> Confirm Dependency
              </button>

              <div className="pt-2 border-t border-stone-100 max-h-36 overflow-y-auto space-y-1 text-[11px]">
                {dependencies.map((d) => {
                  const s = assets.find((a) => a.id === d.sourceAssetId)?.code ?? d.sourceAssetId;
                  const t = assets.find((a) => a.id === d.targetAssetId)?.code ?? d.targetAssetId;
                  return (
                    <div key={d.id} className="text-stone-700">
                      <strong>{s}</strong> {d.relationshipType} <strong>{t}</strong>
                      {d.notes ? ` — ${d.notes}` : ""}
                    </div>
                  );
                })}
              </div>
            </form>
          </div>
        </>
      )}

      {/* Edit Domain Modal */}
      {editingDomain && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-md p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900">Edit CNS Domain</h3>
              <button type="button" onClick={() => setEditingDomain(null)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>
            <input
              type="text"
              value={editingDomain.name}
              onChange={(e) => setEditingDomain({ ...editingDomain, name: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-stone-300"
            />
            <select
              value={editingDomain.parentGroup}
              onChange={(e) =>
                setEditingDomain({ ...editingDomain, parentGroup: e.target.value })
              }
              className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option>Communication</option>
              <option>Navigation</option>
              <option>Surveillance</option>
              <option>Supporting Infrastructure</option>
            </select>
            <textarea
              rows={2}
              value={editingDomain.description}
              onChange={(e) =>
                setEditingDomain({ ...editingDomain, description: e.target.value })
              }
              className="w-full px-2.5 py-1.5 rounded border border-stone-300"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingDomain(null)}
                className="px-3 py-1.5 rounded border border-stone-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpsertDomain(editingDomain);
                  setEditingDomain(null);
                }}
                className="px-4 py-1.5 rounded bg-stone-900 text-white font-medium"
              >
                Save Domain
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Location Modal */}
      {editingLocation && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900">
                Edit Location: {editingLocation.code}
              </h3>
              <button type="button" onClick={() => setEditingLocation(null)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={editingLocation.code}
                onChange={(e) =>
                  setEditingLocation({ ...editingLocation, code: e.target.value })
                }
                className="px-2.5 py-1.5 rounded border border-stone-300"
              />
              <input
                type="text"
                value={editingLocation.name}
                onChange={(e) =>
                  setEditingLocation({ ...editingLocation, name: e.target.value })
                }
                className="col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={editingLocation.locationType}
                onChange={(e) =>
                  setEditingLocation({ ...editingLocation, locationType: e.target.value })
                }
                className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
              >
                <option>Control Centre</option>
                <option>Airport</option>
                <option>Radar Site</option>
                <option>Main A/G Site</option>
                <option>Fallback A/G Site</option>
                <option>Adjacent FIR</option>
                <option>Network Node</option>
              </select>
              <input
                type="text"
                value={editingLocation.region}
                onChange={(e) =>
                  setEditingLocation({ ...editingLocation, region: e.target.value })
                }
                className="px-2.5 py-1.5 rounded border border-stone-300"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="any"
                value={editingLocation.latitude ?? ""}
                onChange={(e) =>
                  setEditingLocation({
                    ...editingLocation,
                    latitude: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                placeholder="Latitude"
                className="px-2.5 py-1.5 rounded border border-stone-300"
              />
              <input
                type="number"
                step="any"
                value={editingLocation.longitude ?? ""}
                onChange={(e) =>
                  setEditingLocation({
                    ...editingLocation,
                    longitude: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                placeholder="Longitude"
                className="px-2.5 py-1.5 rounded border border-stone-300"
              />
              <input
                type="number"
                step="any"
                value={editingLocation.altitudeM ?? ""}
                onChange={(e) =>
                  setEditingLocation({
                    ...editingLocation,
                    altitudeM: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                placeholder="Altitude (m)"
                className="px-2.5 py-1.5 rounded border border-stone-300"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingLocation(null)}
                className="px-3 py-1.5 rounded border border-stone-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpsertLocation(editingLocation);
                  setEditingLocation(null);
                }}
                className="px-4 py-1.5 rounded bg-stone-900 text-white font-medium"
              >
                Save Location
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Asset Modal */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-stone-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900">
                Edit Asset: {editingAsset.code}
              </h3>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs overflow-y-auto">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={editingAsset.name}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, name: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">CNS Domain</label>
                  <select
                    value={editingAsset.cnsDomain}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, cnsDomain: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  >
                    {cnsDomains.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Equipment Type
                </label>
                <select
                  value={editingAsset.equipmentTypeId ?? ""}
                  onChange={(e) =>
                    setEditingAsset({
                      ...editingAsset,
                      equipmentTypeId: e.target.value || null,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option value="">Unlinked (No Equipment Type)</option>
                  {equipmentTypes.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.code} — {eq.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Lifecycle Status
                  </label>
                  <select
                    value={editingAsset.lifecycleStatus}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, lifecycleStatus: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  >
                    {LIFECYCLE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Parent Asset (if Sub-Part)
                  </label>
                  <select
                    value={editingAsset.parentId ?? ""}
                    onChange={(e) =>
                      setEditingAsset({
                        ...editingAsset,
                        parentId: e.target.value || null,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  >
                    <option value="">Main Asset (No parent)</option>
                    {assets
                      .filter((a) => a.id !== editingAsset.id)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.code} — {a.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Hardware Revision
                  </label>
                  <input
                    type="text"
                    value={editingAsset.hardwareRev}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, hardwareRev: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Software / Firmware Version
                  </label>
                  <input
                    type="text"
                    value={editingAsset.softwareVersion}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, softwareVersion: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Design Authority
                  </label>
                  <input
                    type="text"
                    value={editingAsset.designAuthority}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, designAuthority: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Conformity Route
                  </label>
                  <input
                    type="text"
                    value={editingAsset.conformityRoute}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, conformityRoute: e.target.value })
                    }
                    placeholder="e.g. DPO Certificate / SoC / DDC"
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Certificate / DDC / SoC Ref
                  </label>
                  <input
                    type="text"
                    value={editingAsset.certificateRef}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, certificateRef: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Spares Availability
                  </label>
                  <input
                    type="text"
                    value={editingAsset.sparesStatus}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, sparesStatus: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    End-of-Support Date
                  </label>
                  <input
                    type="date"
                    value={editingAsset.endOfSupportDate}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, endOfSupportDate: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
              </div>
              {locations.length > 0 && (
                <div className="space-y-1">
                  <div className="font-semibold text-stone-700">Associated Locations:</div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded border border-stone-200 bg-stone-50">
                    {locations.map((l) => {
                      const checked = (editingAsset.locationIds ?? []).includes(l.id);
                      return (
                        <label
                          key={l.id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
                            checked
                              ? "bg-amber-100 border-amber-400 text-amber-950 font-semibold"
                              : "bg-white border-stone-200 text-stone-700"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const curr = editingAsset.locationIds ?? [];
                              const next = checked
                                ? curr.filter((x) => x !== l.id)
                                : [...curr, l.id];
                              setEditingAsset({ ...editingAsset, locationIds: next });
                            }}
                          />
                          {l.code}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <AttachmentList
                targetType="asset"
                targetId={editingAsset.id}
                attachments={attachments}
                onAttachFile={onAttachFile}
              />

              <div className="pt-2 flex justify-between gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteAsset(editingAsset.id);
                    setEditingAsset(null);
                  }}
                  className="px-3 py-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50"
                >
                  Remove Asset
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingAsset(null)}
                    className="px-3 py-1.5 rounded border border-stone-300 text-stone-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpsertAsset(editingAsset);
                      setEditingAsset(null);
                    }}
                    className="px-4 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800"
                  >
                    Save Asset Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
