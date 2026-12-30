import { useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, ShieldCheck, X } from "lucide-react";
import type { TriggeredReview } from "../types/cns";

interface ReviewSignOffModalProps {
  open: boolean;
  reviews: TriggeredReview[];
  defaultReviewer: string;
  onCompleteReview: (id: string, reviewedBy: string, reviewNotes: string) => Promise<void>;
  onTriggerManualOmp: () => Promise<void>;
  onClose: () => void;
}

export function ReviewSignOffModal({
  open,
  reviews,
  defaultReviewer,
  onCompleteReview,
  onTriggerManualOmp,
  onClose,
}: ReviewSignOffModalProps) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [reviewer, setReviewer] = useState(defaultReviewer);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const pending = reviews.filter((r) => r.status === "Pending");
  const completed = reviews.filter((r) => r.status === "Completed");
  const activeReview = pending.find((r) => r.id === selectedId) ?? pending[0] ?? null;

  const handleSignOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReview || !reviewer.trim() || !notes.trim()) return;
    setError(null);
    try {
      await onCompleteReview(activeReview.id, reviewer.trim(), notes.trim());
      setNotes("");
      setSelectedId("");
    } catch (err) {
      setError(String(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-stone-200 rounded-xl w-full max-w-3xl max-h-[86vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-stone-900">
              Triggered Reviews & Sign-Off ({pending.length} Pending)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTriggerManualOmp}
              className="px-2.5 py-1 rounded border border-stone-300 bg-stone-50 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
            >
              + Trigger Periodic OMP Review
            </button>
            <button type="button" onClick={onClose} className="text-stone-400 hover:text-stone-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-800">
              {error}
            </div>
          )}

          {pending.length === 0 ? (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>All triggered reviews have been completed and signed off.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 space-y-1.5 max-h-72 overflow-y-auto">
                <div className="font-semibold text-stone-500 uppercase text-[10px]">
                  Pending Reviews
                </div>
                {pending.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left p-2.5 rounded-lg border space-y-0.5 ${
                      activeReview?.id === r.id
                        ? "border-amber-500 bg-amber-50"
                        : "border-stone-200 bg-stone-50 hover:bg-stone-100"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                      <span className="font-bold text-stone-900 truncate">{r.reviewType}</span>
                    </div>
                    <div className="text-[11px] font-medium text-stone-800 truncate">
                      {r.targetLabel}
                    </div>
                    <div className="text-[10px] text-stone-600 line-clamp-2">
                      {r.triggerReason}
                    </div>
                  </button>
                ))}
              </div>

              {activeReview && (
                <form
                  onSubmit={handleSignOff}
                  className="md:col-span-7 p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-3"
                >
                  <div>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                      {activeReview.reviewType}
                    </span>
                    <h3 className="text-sm font-bold text-stone-900 mt-1">
                      {activeReview.targetLabel}
                    </h3>
                    <p className="text-stone-600 mt-0.5">{activeReview.triggerReason}</p>
                    <p className="text-[10px] font-mono text-stone-500 mt-1">
                      Target Record: {activeReview.targetType}:{activeReview.targetId}
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      Reviewed By (Name & Role)
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewer}
                      onChange={(e) => setReviewer(e.target.value)}
                      placeholder="e.g., J. Dupont (Obsolescence Manager)"
                      className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      Review Verification & Outcome Notes
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Confirm record presence, evidence reviewed, and any follow-up actions..."
                      className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!reviewer.trim() || !notes.trim()}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-emerald-700 text-white font-medium hover:bg-emerald-800 disabled:opacity-40"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Verify Record & Sign Off Review
                  </button>
                </form>
              )}
            </div>
          )}

          {completed.length > 0 && (
            <div className="pt-3 border-t border-stone-200 space-y-1.5">
              <div className="font-semibold text-stone-500 uppercase text-[10px]">
                Completed Review Sign-Off Log ({completed.length})
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1.5">
                {completed.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/50 flex items-start justify-between gap-2 text-[11px]"
                  >
                    <div>
                      <div className="font-bold text-stone-900">
                        [{c.reviewType}] {c.targetLabel}
                      </div>
                      <div className="text-stone-700">
                        Signed off by <strong>{c.reviewedBy}</strong> — "{c.reviewNotes}"
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold shrink-0">
                      Record Verified
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
