import { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileArchive,
  GitFork,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

const PHASES = [
  {
    id: "phase1",
    step: "Phase 1",
    title: "Baseline, Hierarchy & Dependency Mapping",
    icon: GitFork,
    standards: "IEC 62402:2019 §5 · ISO 55001 · EN 9278:2018",
    summary:
      "Establish an authoritative, hierarchical inventory of CNS systems, main assets, sub-parts, software/firmware, and external dependencies across domains and physical/logical locations.",
    practices: [
      "Separate main equipment systems (e.g., Radar, VCS, ILS) from critical sub-parts (plot extractors, PA modules, airband channels) and shared infrastructure (OS, timing, WAN).",
      "Map assets to 1 or more physical/operational locations (Control Centres, Radar Heads, Airports, Adjacent FIRs) to expose geographic and operational blast radius.",
      "Require engineering confirmation for all dependencies so common-mode exposures (e.g., multiple independent radars sharing one unsupported RTOS/timing card) surface automatically.",
    ],
    pitfall:
      "Treating systems as isolated silos—missing shared software platforms, timing cards, or single-source repair depots that affect multiple services simultaneously.",
  },
  {
    id: "phase2",
    step: "Phase 2",
    title: "Evidence Gathering & Claim Traceability",
    icon: FileArchive,
    standards: "IEC 62402:2019 §6 · IAEA SSG-48",
    summary:
      "Collect and preserve original technical, commercial, and regulatory evidence unchanged (SHA-256), separating source authority from verification and current validity.",
    practices: [
      "Track Source Authority (e.g., OEM notice vs. informal note), Verification Status (Verified, Corroborated, Unverified, Disputed, Superseded), and Temporal Validity independently.",
      "Attach original files unchanged into the content-addressed repository so every claim can be audited back to its exact source bytes.",
      "Decompose documents into atomic claims: an OEM End-of-Support notice proves when depot repair stops, NOT that third-party repair or functional substitution is impossible.",
    ],
    pitfall:
      "Treating an unverified supplier email or outdated bulletin as definitive proof that an entire system must be replaced immediately.",
  },
  {
    id: "phase3",
    step: "Phase 3",
    title: "Dual-Dimension Assessment & Prioritisation",
    icon: ClipboardList,
    standards: "IEC 62402:2019 §7 · US DoD SD-22 · IAEA SSG-48",
    summary:
      "Assess technical lifecycle status and organisational exposure independently, using deterministic scoring only as a prioritisation aid—never as a substitute for safety assurance.",
    practices: [
      "Keep Lifecycle Status (e.g., End of support announced) strictly independent from Obsolescence Exposure (Critical/High/Moderate/Low). Obsolete equipment is not automatically unsafe.",
      "Evaluate all 7 domains: Manufacturer/Supplier, Technical Maintainability, Operational Significance, Safety Considerations, Information Security (Part-IS), Regulatory/DA, and Economic/Strategic.",
      "Use deterministic scoring (R = C × E × T × M) to prioritise engineering attention, while keeping formal safety risk strictly inside the ANSP Safety Management System (SMS).",
      "Lock Approved assessments as immutable versions; amendments spawn v+1 while preserving the historical baseline.",
    ],
    pitfall:
      "Auto-deriving 'Critical Risk' solely from an EoS date, or silently overwriting an approved assessment when new supplier news arrives.",
  },
  {
    id: "phase4",
    step: "Phase 4",
    title: "Non-Editorial AI Challenge & Resolution Planning",
    icon: Scale,
    standards: "EU 2017/373 · EU 2023/1768 & 1769 · EU 2023/203",
    summary:
      "Use non-editorial AI challenges to stress-test evidence and assumptions, then compare proportionate mitigation strategies across all 9 lifecycle cost categories.",
    practices: [
      "Run the 6 AI Challenge modes (Evidence, Lifecycle, Safety/Ops, Regulatory/DA, Mitigation, Hostile-but-Fair) to uncover blind spots. Disposition every observation with a recorded rationale.",
      "Compare proportionate options—Monitoring, Refurbishment, Strategic Spares (LTB), Alternative Sourcing, Functional Substitution, Redesign, or Full Replacement—without assuming replacement is always best.",
      "Model all 9 lifecycle cost categories (Support, Maintenance, Spares, Mitigation, Replacement, Transition, Training, Decommissioning, Residual Support) alongside weighted non-financial criteria.",
      "Explicitly separate OEM Design Authority / Equipment Conformity (EU 2023/1768, 2023/1769) from ANSP Functional-System Change Assurance (EU 2017/373).",
    ],
    pitfall:
      "Allowing an AI to select an option, or treating an OEM Statement of Compliance (SoC) as proof that ANSP operational integration obligations are satisfied.",
  },
  {
    id: "phase5",
    step: "Phase 5",
    title: "Formal Governance, Delivery & Verification",
    icon: ShieldCheck,
    standards: "ISO 55001 · Responsible.ai Governance",
    summary:
      "Record accountable human decisions with segregation of duties, cryptographic integrity seals, traceable delivery actions, and outcome verification.",
    practices: [
      "Enforce Segregation of Duties: the decision owner cannot self-approve, and read-only/commercial roles cannot alter technical criticality.",
      "Seal approved decisions with SHA-256 hashes pinning exact assessment versions, regulatory library versions, and evidence counts.",
      "Track delivery actions and templated, BM25-searchable ORB/Safety meeting minutes. Closing an action NEVER auto-closes an obsolescence issue—human verification of residual exposure is required.",
    ],
    pitfall:
      "Closing an obsolescence risk simply because a procurement PO was issued or a meeting was held, without verifying that operational exposure was actually reduced.",
  },
];

export function GuideModal({ open, onClose }: GuideModalProps) {
  const [activePhase, setActivePhase] = useState("phase1");
  if (!open) return null;

  const current = PHASES.find((p) => p.id === activePhase) ?? PHASES[0];
  const Icon = current.icon;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-stone-200 rounded-xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-stone-900">
              Systematic Obsolescence Management — Best-Practice Process Guide
            </h2>
          </div>
          <button type="button" onClick={onClose} className="text-stone-400 hover:text-stone-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-stone-700 overflow-y-auto">
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Core Ethos: Evidence-Led, Proportionate, Non-Editorial Assurance
            </div>
            <p>
              Effective obsolescence management for safety-critical CNS infrastructure does{" "}
              <strong>not</strong> presume that obsolete equipment is unsafe, nor that replacement
              is always the optimal response. This engine enforces a repeatable, auditable 5-phase
              lifecycle aligned with <strong>IEC 62402:2019</strong>, <strong>DoD SD-22</strong>,{" "}
              <strong>EN 9278:2018</strong>, <strong>IAEA SSG-48</strong>, <strong>ISO 55001</strong>,
              and European ATM/ANS regulations.
            </p>
          </div>

          {/* Phase Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {PHASES.map((p) => {
              const PIcon = p.icon;
              const active = p.id === activePhase;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePhase(p.id)}
                  className={`p-2 rounded-lg border text-left transition-colors ${
                    active
                      ? "bg-stone-900 text-white border-stone-900"
                      : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  <div className="flex items-center gap-1 text-[10px] font-semibold opacity-80">
                    <PIcon className={`w-3 h-3 ${active ? "text-amber-400" : "text-amber-600"}`} />
                    {p.step}
                  </div>
                  <div className="font-semibold text-[11px] leading-tight mt-0.5">
                    {p.title}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Phase Detail */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">
                  {current.step}: {current.title}
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-semibold">
                {current.standards}
              </span>
            </div>

            <p className="text-stone-700 leading-relaxed">{current.summary}</p>

            <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-stone-200">
              <div className="font-bold text-stone-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Systematic Best Practices
              </div>
              <ul className="list-disc pl-5 space-y-1 text-stone-700">
                {current.practices.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>Common Pitfall Avoided:</strong> {current.pitfall}
              </div>
            </div>
          </div>

          {/* How the Assistant Can Help */}
          <div className="p-3.5 rounded-lg border border-stone-200 bg-white text-[11px] space-y-1">
            <div className="font-bold text-stone-900">How the Review Assistant Can Help</div>
            <p className="text-stone-600">
              Use the Review Assistant in the right panel whenever you want a structured second
              look—checking whether claims match your evidence, surfacing shared dependencies,
              testing mitigation assumptions, or highlighting regulatory/DA questions to verify.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
