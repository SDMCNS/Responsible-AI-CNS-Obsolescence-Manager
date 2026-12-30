import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { FileText, Paperclip } from "lucide-react";
import type { AttachedFile } from "../../types/cns";

interface AttachmentListProps {
  targetType: string;
  targetId: string;
  attachments: AttachedFile[];
  onAttachFile: (targetType: string, targetId: string, sourcePath: string) => Promise<void>;
}

export function AttachmentList({
  targetType,
  targetId,
  attachments,
  onAttachFile,
}: AttachmentListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const matching = attachments.filter(
    (a) => a.targetType === targetType && a.targetId === targetId,
  );

  const pickAndAttach = async () => {
    const selected = await open({
      multiple: false,
      title: "Attach Original File (Preserved Unchanged with SHA-256)",
    });
    if (typeof selected === "string" && selected) {
      await onAttachFile(targetType, targetId, selected);
    }
  };

  return (
    <div className="pt-2 border-t border-stone-200 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
          Original File Attachments ({matching.length})
        </span>
        <button
          type="button"
          onClick={pickAndAttach}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-stone-300 bg-white text-[11px] font-medium text-stone-700 hover:bg-stone-100"
        >
          <Paperclip className="w-3 h-3 text-amber-600" /> Attach File
        </button>
      </div>

      {matching.length > 0 && (
        <div className="space-y-1">
          {matching.map((att) => (
            <div
              key={att.id}
              className="p-2 rounded bg-white border border-stone-200 text-[11px] space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(expandedId === att.id ? null : att.id)
                  }
                  className="inline-flex items-center gap-1 font-semibold text-stone-800 hover:text-amber-700 truncate"
                >
                  <FileText className="w-3 h-3 text-amber-600 shrink-0" />
                  {att.originalFilename}
                </button>
                <span className="text-[10px] text-stone-400 font-mono shrink-0">
                  {Math.max(1, Math.round(att.sizeBytes / 1024))} KB · {att.sha256Hash.slice(0, 10)}…
                </span>
              </div>
              {expandedId === att.id && att.extractedPreview && (
                <pre className="p-2 rounded bg-stone-50 border border-stone-200 text-[10px] text-stone-700 whitespace-pre-wrap max-h-32 overflow-y-auto">
                  {att.extractedPreview}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
