import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, FolderPlus, Plus, X } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { LIFECYCLE_STATUSES } from "../data/frameworksAndRegs";
import type {
  BlankPortfolioWizardPayload,
  CnsAsset,
  CnsDomainDef,
  CnsLocation,
  EquipmentType,
} from "../types/cns";

interface BlankPortfolioWizardModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: BlankPortfolioWizardPayload) => Promise<void>;
}

const DEFAULT_DOMAINS: Array<{ name: string; parentGroup: string; description: string }> = [
  { name: "Ground-Ground Comms", parentGroup: "Communication", description: "Inter-centre and tower voice/hotline switching (VCS, VoIP, MFC/ATS-QSIG)." },
  { name: "Air-Ground Comms", parentGroup: "Communication", description: "VHF/UHF airband transmitters, receivers, and emergency backup radios." },
  { name: "Data Comms", parentGroup: "Communication", description: "AMHS/AFTN, OLDI/FMTP, ASTERIX distribution, and CPDLC/datalink." },
  { name: "Networks", parentGroup: "Communication", description: "MPLS/SDH WAN, microwave links, PTP/NTP timing, and CNS LAN infrastructure." },
  { name: "Navigation", parentGroup: "Navigation", description: "ILS, VOR/DME, NDB, and GBAS precision approach and en-route aids." },
  { name: "Surveillance", parentGroup: "Surveillance", description: "PSR, MSSR Mode-S, WAM, and ADS-B surveillance sensors and trackers." },
  { name: "Supporting Infrastructure", parentGroup: "Supporting Infrastructure", description: "Shared real-time OS platforms, power/UPS, masts, and environmental systems." },
];

export function BlankPortfolioWizardModal({
  open,
  onClose,
  onCreate,
}: BlankPortfolioWizardModalProps) {
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);

  // Step 1: Identity & OMP
  const [name, setName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [description, setDescription] = useState("");
  const [ompOwner, setOmpOwner] = useState("Obsolescence Manager");
  const [ompCadenceMonths, setOmpCadenceMonths] = useState(12);
  const [ompScope, setOmpScope] = useState("All Safety-Critical & Mission-Critical CNS Infrastructure");

  // Step 2: Domains
  const [selectedDomains, setSelectedDomains] = useState<string[]>(
    DEFAULT_DOMAINS.map((d) => d.name)
  );
  const [customDomains, setCustomDomains] = useState<
    Array<{ name: string; parentGroup: string; description: string }>
  >([]);
  const [newDomName, setNewDomName] = useState("");
  const [newDomGroup, setNewDomGroup] = useState("Communication");

  // Step 3: First Location (Optional)
  const [locCode, setLocCode] = useState("");
  const [locName, setLocName] = useState("");
  const [locType, setLocType] = useState("Control Centre");
  const [locRegion, setLocRegion] = useState("");
  const [locLat, setLocLat] = useState("");
  const [locLon, setLocLon] = useState("");
  const [locAlt, setLocAlt] = useState("");

  // Step 4: First Equipment Type & Deployed Asset (Optional)
  const [eqCode, setEqCode] = useState("");
  const [eqName, setEqName] = useState("");
  const [eqMfg, setEqMfg] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqDomain, setEqDomain] = useState(DEFAULT_DOMAINS[0].name);
  const [eqLifecycle, setEqLifecycle] = useState<string>(LIFECYCLE_STATUSES[0]);
  const [assetCode, setAssetCode] = useState("");
  const [assetName, setAssetName] = useState("");

  if (!open) return null;

  const allDomainDefs = [...DEFAULT_DOMAINS, ...customDomains];
  const activeDomainNames = allDomainDefs
    .filter((d) => selectedDomains.includes(d.name))
    .map((d) => d.name);

  const handleFinish = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const domains: CnsDomainDef[] = allDomainDefs
        .filter((d) => selectedDomains.includes(d.name))
        .map((d) => ({
          id: uuidv4(),
          name: d.name,
          parentGroup: d.parentGroup,
          description: d.description,
          createdAt: now,
        }));

      const firstLocation: CnsLocation | null =
        locCode.trim() && locName.trim()
          ? {
              id: uuidv4(),
              code: locCode.trim(),
              name: locName.trim(),
              locationType: locType,
              region: locRegion.trim(),
              latitude: locLat.trim() ? Number(locLat) : null,
              longitude: locLon.trim() ? Number(locLon) : null,
              altitudeM: locAlt.trim() ? Number(locAlt) : null,
              notes: "",
              createdAt: now,
            }
          : null;

      const eqId = uuidv4();
      const chosenDomain = activeDomainNames.includes(eqDomain)
        ? eqDomain
        : activeDomainNames[0] || "Surveillance";

      const firstEquipmentType: EquipmentType | null =
        eqCode.trim() && eqName.trim()
          ? {
              id: eqId,
              code: eqCode.trim(),
              name: eqName.trim(),
              manufacturer: eqMfg.trim(),
              model: eqModel.trim(),
              cnsDomain: chosenDomain,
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
            }
          : null;

      const firstAsset: CnsAsset | null =
        assetCode.trim() && assetName.trim()
          ? {
              id: uuidv4(),
              code: assetCode.trim(),
              name: assetName.trim(),
              description: "",
              hierarchyLevel: "Equipment System",
              cnsDomain: chosenDomain,
              equipmentTypeId: firstEquipmentType ? firstEquipmentType.id : null,
              parentId: null,
              locationIds: firstLocation ? [firstLocation.id] : [],
              location: firstLocation ? firstLocation.code : "",
              operationalFunction: "",
              manufacturer: eqMfg.trim(),
              model: eqModel.trim(),
              hardwareRev: "",
              softwareVersion: "",
              operationalCriticality: "Safety-Critical",
              redundancy: "",
              degradedMode: "",
              operationalOwner: organisation.trim() || "Operations",
              engineeringOwner: "CNS Engineering",
              conformityRoute: "",
              certificateRef: "",
              designAuthority: "",
              lifecycleStatus: eqLifecycle,
              endOfSaleDate: "",
              endOfSupportDate: "",
              sparesStatus: "",
              repairStatus: "",
              leadTimeMonths: 12,
              createdAt: now,
              updatedAt: now,
            }
          : null;

      await onCreate({
        name: name.trim(),
        organisation: organisation.trim() || "ANSP",
        description: description.trim(),
        ompOwner: ompOwner.trim(),
        ompCadenceMonths,
        ompScope: ompScope.trim(),
        domains,
        firstLocation,
        firstEquipmentType,
        firstAsset,
      });
      setStep(1);
      setName("");
      setOrganisation("");
      setDescription("");
      setLocCode("");
      setLocName("");
      setEqCode("");
      setEqName("");
      setAssetCode("");
      setAssetName("");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-stone-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-stone-900">
              New Blank Portfolio Wizard — Step {step} of 4
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-5 pt-3 pb-2 bg-stone-50 border-b border-stone-200 grid grid-cols-4 gap-2 text-[11px]">
          {[
            "1. Identity & OMP",
            "2. CNS Domains",
            "3. First Location",
            "4. First Equipment",
          ].map((label, idx) => {
            const s = idx + 1;
            const active = s === step;
            const done = s < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => (s === 1 || name.trim() ? setStep(s) : null)}
                className={`px-2 py-1 rounded text-left font-medium border ${
                  active
                    ? "bg-stone-900 text-white border-stone-900"
                    : done
                      ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                      : "bg-white text-stone-500 border-stone-200"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-stone-600">
                Establish the portfolio identity and Obsolescence Management Plan (OMP) baseline.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Portfolio Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Borduria Civil Aviation CNS"
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Organisation / ANSP
                  </label>
                  <input
                    type="text"
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                    placeholder="e.g. Borduria ANS"
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Scope, airspace, or operational portfolio notes..."
                  className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-stone-200">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">OMP Owner</label>
                  <input
                    type="text"
                    value={ompOwner}
                    onChange={(e) => setOmpOwner(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    OMP Review Cadence (Months)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={ompCadenceMonths}
                    onChange={(e) => setOmpCadenceMonths(Number(e.target.value) || 12)}
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">OMP Scope</label>
                  <input
                    type="text"
                    value={ompScope}
                    onChange={(e) => setOmpScope(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-stone-600">
                Select which CNS domains to include in this portfolio, or add custom domains.
              </p>
              <div className="space-y-1.5">
                {allDomainDefs.map((d) => {
                  const checked = selectedDomains.includes(d.name);
                  return (
                    <label
                      key={d.name}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer ${
                        checked
                          ? "bg-amber-50/70 border-amber-300"
                          : "bg-stone-50 border-stone-200 text-stone-500"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedDomains(
                            checked
                              ? selectedDomains.filter((x) => x !== d.name)
                              : [...selectedDomains, d.name]
                          )
                        }
                        className="mt-0.5"
                      />
                      <div>
                        <div className="font-semibold text-stone-900">
                          {d.name}{" "}
                          <span className="text-[10px] font-normal text-stone-500">
                            ({d.parentGroup})
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-600">{d.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-stone-200 flex gap-2">
                <input
                  type="text"
                  value={newDomName}
                  onChange={(e) => setNewDomName(e.target.value)}
                  placeholder="Custom domain name..."
                  className="flex-1 px-2.5 py-1.5 rounded border border-stone-300"
                />
                <select
                  value={newDomGroup}
                  onChange={(e) => setNewDomGroup(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                >
                  <option>Communication</option>
                  <option>Navigation</option>
                  <option>Surveillance</option>
                  <option>Supporting Infrastructure</option>
                </select>
                <button
                  type="button"
                  disabled={!newDomName.trim()}
                  onClick={() => {
                    const trimmed = newDomName.trim();
                    if (!allDomainDefs.some((d) => d.name === trimmed)) {
                      setCustomDomains([
                        ...customDomains,
                        { name: trimmed, parentGroup: newDomGroup, description: "Custom CNS domain" },
                      ]);
                      setSelectedDomains([...selectedDomains, trimmed]);
                    }
                    setNewDomName("");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-stone-600">
                Optionally register your first operational site or facility (you can skip this step and add locations later).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={locCode}
                  onChange={(e) => setLocCode(e.target.value)}
                  placeholder="Code (e.g. ACC-01)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="text"
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="Location Name (e.g. Central ACC)"
                  className="md:col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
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
                  placeholder="Region / FIR"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <input
                  type="number"
                  step="0.0001"
                  value={locLat}
                  onChange={(e) => setLocLat(e.target.value)}
                  placeholder="Latitude (optional)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="number"
                  step="0.0001"
                  value={locLon}
                  onChange={(e) => setLocLon(e.target.value)}
                  placeholder="Longitude (optional)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
                <input
                  type="number"
                  step="1"
                  value={locAlt}
                  onChange={(e) => setLocAlt(e.target.value)}
                  placeholder="Altitude m (optional)"
                  className="px-2.5 py-1.5 rounded border border-stone-300"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <p className="text-stone-600">
                Optionally define your first Equipment Type (for shared risk/assessment tracking) and its first Deployed Asset instance.
              </p>
              <div className="p-3 rounded-lg border border-stone-200 bg-stone-50 space-y-2">
                <div className="font-bold text-stone-800">First Equipment Type (Optional)</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={eqCode}
                    onChange={(e) => setEqCode(e.target.value)}
                    placeholder="Type Code (e.g. EQ-01)"
                    className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  />
                  <input
                    type="text"
                    value={eqName}
                    onChange={(e) => setEqName(e.target.value)}
                    placeholder="Equipment Type Name"
                    className="col-span-2 px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={eqMfg}
                    onChange={(e) => setEqMfg(e.target.value)}
                    placeholder="Manufacturer"
                    className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  />
                  <input
                    type="text"
                    value={eqModel}
                    onChange={(e) => setEqModel(e.target.value)}
                    placeholder="Model"
                    className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={eqDomain}
                    onChange={(e) => setEqDomain(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  >
                    {(activeDomainNames.length > 0
                      ? activeDomainNames
                      : DEFAULT_DOMAINS.map((d) => d.name)
                    ).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={eqLifecycle}
                    onChange={(e) => setEqLifecycle(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  >
                    {LIFECYCLE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-stone-200 bg-stone-50 space-y-2">
                <div className="font-bold text-stone-800">First Deployed Asset Instance (Optional)</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={assetCode}
                    onChange={(e) => setAssetCode(e.target.value)}
                    placeholder="Asset Code (e.g. RAD-01)"
                    className="px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  />
                  <input
                    type="text"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="Deployed Asset Name"
                    className="col-span-2 px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-stone-200 bg-stone-50 flex items-center justify-between text-xs">
          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            )}
          </div>
          <div className="flex gap-2">
            {step < 4 ? (
              <>
                <button
                  type="button"
                  disabled={!name.trim() || busy}
                  onClick={handleFinish}
                  className="px-3 py-1.5 rounded border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                >
                  Skip & Create Now
                </button>
                <button
                  type="button"
                  disabled={step === 1 && !name.trim()}
                  onClick={() => setStep(step + 1)}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
                >
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!name.trim() || busy}
                onClick={handleFinish}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded bg-emerald-700 text-white font-medium hover:bg-emerald-800 disabled:opacity-40"
              >
                <Check className="w-3.5 h-3.5" />
                {busy ? "Creating..." : "Create Blank Portfolio"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
