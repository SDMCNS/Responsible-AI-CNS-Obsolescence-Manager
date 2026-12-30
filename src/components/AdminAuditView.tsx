import { useState } from "react";
import { Download, FilePlus2, ShieldCheck, Sliders, Sparkles, Upload } from "lucide-react";
import type { AuditEvent, ScoringConfig } from "../types/cns";
import { HelpTip } from "./shared/HelpTip";

interface AdminAuditViewProps {
  auditEvents: AuditEvent[];
  activeRole: string;
  scoringConfig: ScoringConfig;
  onSaveScoringConfig: (cfg: ScoringConfig) => Promise<void>;
  onExportJson: () => Promise<void>;
  onImportJson: () => Promise<void>;
  onNewBlankDataset: () => Promise<void>;
  onLoadSyldaviaSample: () => Promise<void>;
  onOpenSettings: () => void;
}

export function AdminAuditView({
  auditEvents,
  activeRole,
  scoringConfig,
  onSaveScoringConfig,
  onExportJson,
  onImportJson,
  onNewBlankDataset,
  onLoadSyldaviaSample,
  onOpenSettings,
}: AdminAuditViewProps) {
  const [cfg, setCfg] = useState<ScoringConfig>(scoringConfig);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <section className="bg-white border border-stone-200 rounded-xl p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Administration, RBAC & Hash-Chained Audit Trail
          </h2>
          <p className="text-xs text-stone-600">
            Active Role: <strong>{activeRole}</strong> · Enforced in Rust (Auditor is read-only;
            Procurement/Finance cannot edit technical assessments; Segregation of Duties blocks
            self-approval).
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-4 py-2 rounded-md bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
        >
          Open Settings, Role & Backups
        </button>
      </section>

      <section className="bg-white border border-stone-200 rounded-xl p-5 flex items-center justify-between gap-3 flex-wrap text-xs">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-stone-900">
            Dataset Management (SQLite + Portable JSON Export / Import)
          </h3>
          <p className="text-stone-600">
            Work on your own dataset in the local SQLite DB, export/import complete portfolios as
            JSON, or load the Syldavia (SANS) coastal ANSP sample case.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 bg-white text-stone-800 font-medium hover:bg-stone-50"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={onImportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 bg-white text-stone-800 font-medium hover:bg-stone-50"
          >
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <button
            type="button"
            onClick={onNewBlankDataset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 bg-stone-50 text-stone-800 font-medium hover:bg-stone-100"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> New Blank Dataset
          </button>
          <button
            type="button"
            onClick={onLoadSyldaviaSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-amber-900 font-medium hover:bg-amber-100"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Load Syldavia Sample
          </button>
        </div>
      </section>

      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-600" />
            Configurable Prioritisation Scoring Model
          </h3>
          <HelpTip
            align="right"
            text="Only System administrator or Obsolescence manager may modify scoring weights or formula mode."
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 items-end">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Formula Mode</label>
            <select
              value={cfg.formulaMode}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  formulaMode: e.target.value as ScoringConfig["formulaMode"],
                })
              }
              className="w-full px-2.5 py-1.5 rounded border border-stone-300 bg-white"
            >
              <option value="product">R = C × E × T × M</option>
              <option value="weighted_sum">Weighted Sum (×10)</option>
            </select>
          </div>
          {(
            [
              ["C Weight", "cWeight"],
              ["E Weight", "eWeight"],
              ["T Weight", "tWeight"],
              ["M Weight", "mWeight"],
            ] as const
          ).map(([lbl, key]) => (
            <div key={key}>
              <label className="block font-semibold text-stone-700 mb-1">{lbl}</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={cfg[key]}
                onChange={(e) => setCfg({ ...cfg, [key]: Number(e.target.value) || 1 })}
                className="w-full px-2.5 py-1.5 rounded border border-stone-300"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => onSaveScoringConfig(cfg)}
            className="px-3 py-1.5 rounded bg-stone-900 text-white font-medium hover:bg-stone-800"
          >
            Save Formula
          </button>
        </div>
      </section>

      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-stone-900">
          Hash-Chained Append-Only Audit Log ({auditEvents.length})
        </h3>
        <div className="space-y-2 max-h-[500px] overflow-y-auto">
          {auditEvents.map((ev) => (
            <div
              key={ev.id}
              className="p-3 rounded-lg border border-stone-200 bg-stone-50 text-xs flex items-start justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      ev.actorType === "human"
                        ? "bg-emerald-100 text-emerald-800"
                        : ev.actorType === "ai_assistant"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {ev.actorType}
                  </span>
                  <span className="font-bold text-stone-900">{ev.action}</span>
                  <span className="text-[11px] font-mono text-stone-500">[{ev.targetRecord}]</span>
                </div>
                <p className="text-stone-700">
                  {ev.details} <span className="text-stone-400">({ev.actor})</span>
                </p>
                <p className="font-mono text-[10px] text-stone-500">
                  Hash: {ev.contentHash.slice(0, 16)}… ← Prev: {ev.prevHash.slice(0, 16)}…
                </p>
              </div>
              <span className="text-[10px] text-stone-400 shrink-0 font-mono">
                {new Date(ev.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
