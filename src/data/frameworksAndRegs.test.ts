import { describe, expect, it } from "vitest";
import {
  MEETING_TEMPLATES,
  computeAssessmentCompleteness,
  computeRiskPrioritisationIndex,
  computeTotalLifecycleCost,
} from "./frameworksAndRegs";
import type { ObsolescenceAssessment, ResolutionOption } from "../types/cns";

describe("CNS deterministic scoring, 9-category lifecycle cost, and meeting templates", () => {
  it("computes deterministic R = C * E * T * M and weighted_sum modes", () => {
    expect(computeRiskPrioritisationIndex(4, 4, 3, 3)).toBe(144);
    expect(
      computeRiskPrioritisationIndex(4, 4, 3, 3, {
        cWeight: 2,
        eWeight: 1,
        tWeight: 1,
        mWeight: 1,
        formulaMode: "weighted_sum",
        updatedAt: "",
      }),
    ).toBe(180);
  });

  it("sums all 9 lifecycle cost categories deterministically", () => {
    const opt: ResolutionOption = {
      id: "o1",
      assetId: "a1",
      equipmentTypeIds: [],
      impactedAssetIds: [],
      title: "Option",
      strategyType: "Functional substitution",
      description: "",
      designAuthImplications: "",
      regulatoryImplications: "",
      safetyRequirements: "",
      cybersecurityImplications: "",
      continuedSupportCost: 10,
      maintenanceCost: 20,
      sparePartsCost: 30,
      mitigationCost: 40,
      replacementCost: 50,
      transitionCost: 60,
      trainingCost: 70,
      decommissioningCost: 80,
      residualSupportCost: 90,
      durationMonths: 12,
      residualExposure: "Low",
      criteriaScoresJson: "{}",
      pros: "",
      cons: "",
      createdAt: "",
    };
    expect(computeTotalLifecycleCost(opt)).toBe(450);
  });

  it("computes assessment completeness and provides 4 meeting minute templates", () => {
    const sample: ObsolescenceAssessment = {
      id: "a1",
      assetId: "asset1",
      equipmentTypeId: "eq1",
      version: 1,
      lifecycleStatus: "End of support announced",
      exposureLevel: "High",
      interventionHorizon: "Active",
      cScore: 4,
      eScore: 4,
      tScore: 3,
      mScore: 3,
      rIndex: 144,
      manufacturerNotes: "OEM EoS 2027",
      maintainabilityNotes: "Spares 36m",
      operationalNotes: "Dual radar",
      safetyNotes: "",
      securityNotes: "",
      regulatoryNotes: "",
      economicNotes: "",
      assessor: "Eng",
      approvalState: "Draft",
      contentHash: null,
      updatedAt: "",
    };
    expect(computeAssessmentCompleteness(sample).percent).toBe(63);
    expect(MEETING_TEMPLATES.length).toBe(4);
  });
});
