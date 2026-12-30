import { useState } from "react";
import { CheckCircle2, FileArchive, Link2, Plus } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import type {
  AttachedFile,
  CnsAsset,
  EvidenceClaim,
  EvidenceRecord,
} from "../types/cns";
import { AttachmentList } from "./shared/AttachmentList";
import { HelpTip } from "./shared/HelpTip";

interface EvidenceViewProps {
  assets: CnsAsset[];
  evidence: EvidenceRecord[];
  claims: EvidenceClaim[];
  attachments: AttachedFile[];
  onUpsertEvidence: (item: EvidenceRecord) => Promise<void>;
  onUpsertClaim: (item: EvidenceClaim) => Promise<void>;
  onAttachFile: (targetType: string, targetId: string, sourcePath: string) => Promise<void>;
}

export function EvidenceView({
  assets,
  evidence,
  claims,
  attachments,
  onUpsertEvidence,
  onUpsertClaim,
  onAttachFile,
}: EvidenceViewProps) {
  const [title, setTitle] = useState("");
  const [evType, setEvType] = useState("End-of-support notification");
  const [org, setOrg] = useState("");
  const [authority, setAuthority] = useState("Primary / authoritative");
  const [verification, setVerification] = useState("Unverified");
  const [validity, setValidity] = useState("Current");
  const [extracted, setExtracted] = useState("");

  const [claimEvId, setClaimEvId] = useState("");
  const [claimAssetId, setClaimAssetId] = useState("");
  const [claimText, setClaimText] = useState("");

  const addEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onUpsertEvidence({
      id: uuidv4(),
      title: title.trim(),
      description: "",
      evidenceType: evType,
      originatingOrg: org.trim(),
      pubDate: new Date().toISOString().slice(0, 10),
      sourceAuthority: authority,
      verificationStatus: verification,
      temporalValidity: validity,
      sha256Hash: "",
      fileRef: "",
      extractedText: extracted.trim(),
      reviewer: "CNS Engineering",
      createdAt: new Date().toISOString(),
    });
    setTitle("");
    setOrg("");
    setExtracted("");
  };

  const addClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimEvId || !claimText.trim()) return;
    await onUpsertClaim({
      id: uuidv4(),
      evidenceId: claimEvId,
      assetId: claimAssetId || null,
      claimText: claimText.trim(),
      verified: false,
      createdAt: new Date().toISOString(),
    });
    setClaimText("");
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <FileArchive className="w-4 h-4 text-amber-600" />
            Evidence Library, Original Attachments & Claim Traceability ({evidence.length})
          </h2>
          <HelpTip
            align="right"
            text="Attach original files unchanged (SHA-256 verified), manage verification/supersession status, and toggle individual claim verification."
          />
        </div>

        <div className="space-y-3">
          {evidence.map((ev) => {
            const evClaims = claims.filter((c) => c.evidenceId === ev.id);
            return (
              <div
                key={ev.id}
                className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="font-bold text-stone-900">{ev.title}</div>
                    <div className="text-[11px] text-stone-500">
                      {ev.evidenceType} · {ev.originatingOrg || "Unknown issuer"} · {ev.pubDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-800 text-[10px] font-medium">
                      {ev.sourceAuthority}
                    </span>
                    <select
                      value={ev.verificationStatus}
                      onChange={(e) =>
                        onUpsertEvidence({ ...ev, verificationStatus: e.target.value })
                      }
                      className="px-2 py-0.5 rounded border border-stone-300 bg-white text-[10px] font-semibold"
                    >
                      <option>Verified</option>
                      <option>Corroborated</option>
                      <option>Unverified</option>
                      <option>Disputed</option>
                      <option>Superseded</option>
                    </select>
                    <select
                      value={ev.temporalValidity}
                      onChange={(e) =>
                        onUpsertEvidence({ ...ev, temporalValidity: e.target.value })
                      }
                      className="px-2 py-0.5 rounded border border-stone-300 bg-white text-[10px]"
                    >
                      <option>Current</option>
                      <option>Expired</option>
                      <option>Historical</option>
                      <option>Unknown</option>
                    </select>
                  </div>
                </div>

                {ev.extractedText && <p className="text-stone-700">{ev.extractedText}</p>}
                <div className="text-[10px] font-mono text-stone-400">
                  SHA-256: {ev.sha256Hash}
                </div>

                {evClaims.length > 0 && (
                  <div className="pt-2 border-t border-stone-200 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-stone-500">
                      Linked Claims ({evClaims.length})
                    </div>
                    {evClaims.map((cl) => (
                      <div key={cl.id} className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <Link2 className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="text-stone-800">{cl.claimText}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUpsertClaim({ ...cl, verified: !cl.verified })}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                            cl.verified
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-stone-200 text-stone-700 hover:bg-stone-300"
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {cl.verified ? "Verified" : "Provisional"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <AttachmentList
                  targetType="evidence"
                  targetId={ev.id}
                  attachments={attachments}
                  onAttachFile={onAttachFile}
                />
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={addEvidence}
          className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5 text-xs"
        >
          <h3 className="font-bold text-stone-900">Record New Evidence</h3>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Evidence title..."
            className="w-full px-2.5 py-1.5 rounded border border-stone-300"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={evType}
              onChange={(e) => setEvType(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option>Manufacturer lifecycle notice</option>
              <option>End-of-sale notification</option>
              <option>End-of-support notification</option>
              <option>Supplier correspondence</option>
              <option>Security advisory</option>
              <option>Regulatory publication</option>
              <option>Engineering assessment</option>
            </select>
            <input
              type="text"
              value={org}
              onChange={(e) => setOrg(e.target.value)}
              placeholder="Originating organisation"
              className="px-2.5 py-1.5 rounded border border-stone-300"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option>Primary / authoritative</option>
              <option>Official secondary source</option>
              <option>Supplier statement</option>
              <option>Internal technical record</option>
              <option>Third-party interpretation</option>
            </select>
            <select
              value={verification}
              onChange={(e) => setVerification(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option>Unverified</option>
              <option>Verified</option>
              <option>Corroborated</option>
              <option>Disputed</option>
            </select>
            <select
              value={validity}
              onChange={(e) => setValidity(e.target.value)}
              className="px-2 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option>Current</option>
              <option>Expired</option>
              <option>Historical</option>
              <option>Unknown</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={extracted}
            onChange={(e) => setExtracted(e.target.value)}
            placeholder="Key passage / extracted text..."
            className="w-full px-2.5 py-1.5 rounded border border-stone-300"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Record Evidence
          </button>
        </form>

        <form
          onSubmit={addClaim}
          className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5 text-xs"
        >
          <h3 className="font-bold text-stone-900">Link Independent Claim to Evidence</h3>
          <select
            value={claimEvId}
            onChange={(e) => setClaimEvId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
          >
            <option value="">Select evidence document...</option>
            {evidence.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            value={claimAssetId}
            onChange={(e) => setClaimAssetId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
          >
            <option value="">Optional: link to specific asset...</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} — {a.name}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            value={claimText}
            onChange={(e) => setClaimText(e.target.value)}
            placeholder="Specific atomic claim supported by this document..."
            className="w-full px-2.5 py-1.5 rounded border border-stone-300"
          />
          <button
            type="submit"
            disabled={!claimEvId || !claimText.trim()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Link Claim
          </button>
        </form>
      </div>
    </div>
  );
}
