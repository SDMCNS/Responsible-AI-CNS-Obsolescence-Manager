import { useState } from "react";
import { AlertTriangle, BookOpen, Check, Plus, ShieldCheck, XCircle } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import type {
  CnsAsset,
  MethodologyVersion,
  OmpPolicy,
  RegUpdateQueueItem,
  RegulatoryApplicability,
  RegulatorySource,
} from "../types/cns";
import { HelpTip } from "./shared/HelpTip";

interface LibraryViewProps {
  assets: CnsAsset[];
  methodologies: MethodologyVersion[];
  regSources: RegulatorySource[];
  regUpdateQueue: RegUpdateQueueItem[];
  regApplicability: RegulatoryApplicability[];
  ompPolicy: OmpPolicy;
  onSaveOmpPolicy: (p: OmpPolicy) => Promise<void>;
  onQueueRegUpdate: (regId: string, change: string, sourceRef: string) => Promise<void>;
  onResolveRegUpdate: (id: string, status: string) => Promise<void>;
  onUpsertRegApp: (r: RegulatoryApplicability) => Promise<void>;
}

export function LibraryView({
  assets,
  methodologies,
  regSources,
  regUpdateQueue,
  regApplicability,
  ompPolicy,
  onSaveOmpPolicy,
  onQueueRegUpdate,
  onResolveRegUpdate,
  onUpsertRegApp,
}: LibraryViewProps) {
  const [omp, setOmp] = useState<OmpPolicy>(ompPolicy);
  const nonSafetyCaseRegs = regSources.filter((r) => r.id !== "EU-2017-373");
  const [regId, setRegId] = useState(nonSafetyCaseRegs[0]?.id ?? "EU-2023-1768");
  const [article, setArticle] = useState("");
  const [assetId, setAssetId] = useState("");
  const [fn, setFn] = useState("Safety & Regulatory Assurance");
  const [status, setStatus] = useState("Under Review");
  const [notes, setNotes] = useState("");

  const [updRegId, setUpdRegId] = useState(regSources[0]?.id ?? "EU-2018-1139");
  const [updText, setUpdText] = useState("");
  const [updRef, setUpdRef] = useState("");

  const addReg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!article.trim()) return;
    await onUpsertRegApp({
      id: uuidv4(),
      regSourceId: regId,
      articleRef: article.trim(),
      assetId: assetId || null,
      responsibleFunction: fn.trim(),
      status,
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    });
    setArticle("");
    setNotes("");
  };

  const queueUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updText.trim()) return;
    await onQueueRegUpdate(updRegId, updText.trim(), updRef.trim());
    setUpdText("");
    setUpdRef("");
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Obsolescence Management Plan (OMP) Policy (IEC 62402:2019)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 items-end">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Review Cadence (Months)</label>
            <input
              type="number"
              min={1}
              value={omp.cadenceMonths}
              onChange={(e) => setOmp({ ...omp, cadenceMonths: Number(e.target.value) || 12 })}
              className="w-full px-2.5 py-1.5 rounded border border-stone-300"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">OMP Owner</label>
            <input
              type="text"
              value={omp.owner}
              onChange={(e) => setOmp({ ...omp, owner: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-stone-300"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Last Reviewed</label>
            <input
              type="date"
              value={omp.lastReviewed}
              onChange={(e) => setOmp({ ...omp, lastReviewed: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-stone-300"
            />
          </div>
          <button
            type="button"
            onClick={() => onSaveOmpPolicy(omp)}
            className="px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800"
          >
            Save OMP Policy
          </button>
          <div className="md:col-span-4">
            <label className="block font-semibold text-stone-700 mb-1">OMP Scope</label>
            <input
              type="text"
              value={omp.scope}
              onChange={(e) => setOmp({ ...omp, scope: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-stone-300"
            />
          </div>
        </div>
      </section>

      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-amber-600" />
          Version-Controlled Obsolescence Frameworks ({methodologies.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {methodologies.map((f) => (
            <div key={f.id} className="p-3.5 rounded-lg border border-stone-200 bg-stone-50 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-stone-900">
                  {f.reference} (v{f.versionNum})
                </span>
                <span className="text-[10px] text-stone-500">{f.edition}</span>
              </div>
              <p className="text-stone-700">{f.application}</p>
              <p className="text-[11px] text-stone-500 italic">{f.internalGuidance}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900">
            European Regulatory Library & Update Review Queue
          </h2>
          <HelpTip
            align="right"
            text="Regulatory updates enter a review queue first—never silently altering existing assessments or declaring equipment non-compliant."
          />
        </div>

        <div className="space-y-2 text-xs">
          {regSources.map((r) => (
            <div
              key={r.id}
              className="p-3 rounded-lg border border-stone-200 bg-stone-50 flex items-start justify-between gap-3"
            >
              <div>
                <div className="font-bold text-stone-900">
                  {r.citation} — {r.title} (v{r.versionNum})
                </div>
                <p className="text-stone-600">{r.scopeSummary}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                  {r.category}
                </span>
                <div className="text-[10px] text-stone-500 mt-1">{r.versionDate}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Regulatory Update Review Queue */}
        <div className="pt-3 border-t border-stone-200 space-y-2.5 text-xs">
          <h3 className="font-bold text-stone-900">
            Regulatory Update Review Queue ({regUpdateQueue.length})
          </h3>
          {regUpdateQueue.map((u) => (
            <div
              key={u.id}
              className="p-3 rounded-lg border border-amber-200 bg-amber-50/60 flex items-center justify-between gap-3 flex-wrap"
            >
              <div>
                <div className="font-semibold text-stone-900">
                  [{u.regSourceId}] {u.proposedChange}
                </div>
                <div className="text-[11px] text-stone-600">
                  Ref: {u.sourceRef || "—"} · Status: <strong>{u.status}</strong>
                  {u.reviewedBy ? ` (${u.reviewedBy})` : ""}
                </div>
              </div>
              {u.status === "Pending Review" && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onResolveRegUpdate(u.id, "Accepted")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-medium"
                  >
                    <Check className="w-3 h-3" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveRegUpdate(u.id, "Rejected")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-700 text-[11px]"
                  >
                    <XCircle className="w-3 h-3" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}

          <form onSubmit={queueUpdate} className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <select
              value={updRegId}
              onChange={(e) => setUpdRegId(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              {regSources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.citation}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={updText}
              onChange={(e) => setUpdText(e.target.value)}
              placeholder="Proposed regulatory amendment / AMC update..."
              className="md:col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={updRef}
                onChange={(e) => setUpdRef(e.target.value)}
                placeholder="Ref / OJEU"
                className="flex-1 px-2 py-1.5 rounded border border-stone-300"
              />
              <button
                type="submit"
                disabled={!updText.trim()}
                className="px-3 py-1.5 rounded bg-stone-900 text-white font-medium disabled:opacity-40"
              >
                Queue
              </button>
            </div>
          </form>
        </div>

        {/* Applicability Matrix */}
        <div className="pt-3 border-t border-stone-200 space-y-2 text-xs">
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2 text-[11px]">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>EU 2017/373 Boundary:</strong> Functional-system change obligations under
              Regulation (EU) 2017/373 are covered in the ANSP Safety Case and should only be
              flagged in <strong>Considerations & Risks</strong>, never recorded as compliance
              evidence here.
            </span>
          </div>
          <h3 className="font-bold text-stone-900">
            Equipment & Security Regulatory Applicability Matrix ({regApplicability.length})
          </h3>
          {regApplicability.map((ra) => {
            const code = assets.find((a) => a.id === ra.assetId)?.code ?? "Portfolio";
            return (
              <div
                key={ra.id}
                className="p-3 rounded-lg border border-stone-200 bg-white flex items-start justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-stone-900">
                    [{ra.regSourceId}] {ra.articleRef} · <span className="font-mono">{code}</span>
                  </div>
                  <div className="text-[11px] text-stone-600">{ra.notes}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-800 text-[10px] font-semibold shrink-0">
                  {ra.status}
                </span>
              </div>
            );
          })}

          <form onSubmit={addReg} className="pt-2 grid grid-cols-1 md:grid-cols-4 gap-2">
            <select
              value={regId}
              onChange={(e) => setRegId(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              {nonSafetyCaseRegs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.citation}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={article}
              onChange={(e) => setArticle(e.target.value)}
              placeholder="Article / paragraph..."
              className="px-2.5 py-1.5 rounded border border-stone-300"
            />
            <select
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option value="">Portfolio-wide</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option>Under Review</option>
              <option>Applicable - Compliant</option>
              <option>Applicable - Open Question</option>
              <option>Applicable - Action Required</option>
              <option>Not Applicable</option>
            </select>
            <input
              type="text"
              value={fn}
              onChange={(e) => setFn(e.target.value)}
              placeholder="Responsible function..."
              className="px-2.5 py-1.5 rounded border border-stone-300"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes / required evidence..."
              className="md:col-span-2 px-2.5 py-1.5 rounded border border-stone-300"
            />
            <button
              type="submit"
              disabled={!article.trim()}
              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Link Requirement
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
