import type {
  ObsolescenceAssessment,
  ResolutionOption,
  ScoringConfig,
} from "../types/cns";

export const LIFECYCLE_STATUSES = [
  "Supported",
  "Support at risk",
  "End of sale announced",
  "End of support announced",
  "Unsupported but maintainable",
  "Unsupported and increasingly unmaintainable",
  "No viable support or replacement route",
] as const;

export const EXPOSURE_LEVELS = [
  "Critical",
  "High",
  "Moderate",
  "Low",
  "Not yet determined",
] as const;

export const INTERVENTION_HORIZONS = [
  "Strategic",
  "Planned",
  "Active",
  "Urgent",
] as const;

export const CNS_DOMAINS = [
  "Communication",
  "Navigation",
  "Surveillance",
  "Supporting Infrastructure",
] as const;

export const ROLES = [
  "System administrator",
  "CNS asset owner",
  "CNS engineer",
  "Obsolescence manager",
  "Safety specialist",
  "Information security specialist",
  "Regulatory specialist",
  "Procurement",
  "Finance",
  "Decision authority",
  "Auditor / assurance reviewer",
  "Executive management",
] as const;

export const MEETING_TEMPLATES = [
  {
    type: "Obsolescence Review Board (ORB)",
    agendaDefault:
      "1. Newly identified obsolescence exposures & EoS notices\n2. Common-mode dependency review\n3. Prioritisation & resolution gate readiness",
  },
  {
    type: "Safety & Regulatory Change",
    agendaDefault:
      "1. Equipment conformity (EU 2023/1768 & 2023/1769) vs. ANSP change (EU 2017/373)\n2. Safety assessment & degraded-mode review\n3. Part-IS security controls",
  },
  {
    type: "Design Authority & Supplier",
    agendaDefault:
      "1. OEM / DPO supportability & repair lead times\n2. Spares pool & LTB sustainability\n3. Interface / redesign feasibility",
  },
  {
    type: "Executive Portfolio Governance",
    agendaDefault:
      "1. Portfolio exposure & intervention horizons\n2. Capital allocation & unfunded risks\n3. Decisions requiring formal sign-off",
  },
] as const;

export function computeRiskPrioritisationIndex(
  c: number,
  e: number,
  t: number,
  m: number,
  cfg?: ScoringConfig,
): number {
  const cw = cfg?.cWeight ?? 1.0;
  const ew = cfg?.eWeight ?? 1.0;
  const tw = cfg?.tWeight ?? 1.0;
  const mw = cfg?.mWeight ?? 1.0;
  const cf = Math.max(1, c) * cw;
  const ef = Math.max(1, e) * ew;
  const tf = Math.max(1, t) * tw;
  const mf = Math.max(1, m) * mw;
  if (cfg?.formulaMode === "weighted_sum") {
    return Math.round((cf + ef + tf + mf) * 10);
  }
  return Math.round(cf * ef * tf * mf);
}

export function computeTotalLifecycleCost(o: ResolutionOption): number {
  return (
    o.continuedSupportCost +
    o.maintenanceCost +
    o.sparePartsCost +
    o.mitigationCost +
    o.replacementCost +
    o.transitionCost +
    o.trainingCost +
    o.decommissioningCost +
    o.residualSupportCost
  );
}

export function computeAssessmentCompleteness(a: ObsolescenceAssessment): {
  percent: number;
  missing: string[];
} {
  const checks: Array<[string, boolean]> = [
    ["Lifecycle status selected", Boolean(a.lifecycleStatus)],
    ["Exposure level determined", a.exposureLevel !== "Not yet determined"],
    ["Manufacturer & supplier notes", a.manufacturerNotes.trim().length > 5],
    ["Technical maintainability notes", a.maintainabilityNotes.trim().length > 5],
    ["Operational significance notes", a.operationalNotes.trim().length > 5],
    ["Safety considerations notes", a.safetyNotes.trim().length > 5],
    ["Information security notes", a.securityNotes.trim().length > 5],
    ["Regulatory & DA notes", a.regulatoryNotes.trim().length > 5],
  ];
  const passed = checks.filter(([, ok]) => ok).length;
  const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
  return {
    percent: Math.round((passed / checks.length) * 100),
    missing,
  };
}
