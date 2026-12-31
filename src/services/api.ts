import { invoke } from "@tauri-apps/api/core";
import type {
  AiMode,
  AppSettings,
  AssetDependency,
  BackupInfo,
  BlankPortfolioWizardPayload,
  CnsAsset,
  CnsDomainDef,
  CnsLocation,
  ConsiderationItem,
  EquipmentType,
  EvidenceClaim,
  EvidenceRecord,
  GovernanceDecision,
  InterventionAction,
  MeetingMinute,
  MeetingSearchResult,
  MethodologyVersion,
  ObsolescenceAssessment,
  OmpPolicy,
  PortfolioRegistry,
  RegulatoryApplicability,
  RegulatorySource,
  ResolutionOption,
  ScoringConfig,
  WorkspaceBundle,
} from "../types/cns";

export const api = {
  getWorkspaceBundle: () => invoke<WorkspaceBundle>("get_workspace_bundle"),
  loadSampleCnsData: () => invoke<WorkspaceBundle>("load_sample_cns_data"),
  clearWorkspaceDataset: () => invoke<WorkspaceBundle>("clear_workspace_dataset"),
  exportDatasetJson: (destPath: string) =>
    invoke<string>("export_dataset_json", { destPath }),
  importDatasetJson: (sourcePath: string) =>
    invoke<WorkspaceBundle>("import_dataset_json", { sourcePath }),

  attachOriginalFile: (targetType: string, targetId: string, sourcePath: string) =>
    invoke<WorkspaceBundle>("attach_original_file", {
      targetType,
      targetId,
      sourcePath,
    }),

  upsertCnsDomain: (item: CnsDomainDef) =>
    invoke<WorkspaceBundle>("upsert_cns_domain", { item }),
  deleteCnsDomain: (id: string) => invoke<WorkspaceBundle>("delete_cns_domain", { id }),
  upsertEquipmentType: (item: EquipmentType) =>
    invoke<WorkspaceBundle>("upsert_equipment_type", { item }),
  deleteEquipmentType: (id: string) =>
    invoke<WorkspaceBundle>("delete_equipment_type", { id }),
  upsertCnsLocation: (item: CnsLocation) =>
    invoke<WorkspaceBundle>("upsert_cns_location", { item }),
  deleteCnsLocation: (id: string) => invoke<WorkspaceBundle>("delete_cns_location", { id }),
  upsertAsset: (item: CnsAsset) => invoke<WorkspaceBundle>("upsert_asset", { item }),
  deleteAsset: (id: string) => invoke<WorkspaceBundle>("delete_asset", { id }),
  resolveOrphanReview: (id: string) =>
    invoke<WorkspaceBundle>("resolve_orphan_review", { id }),
  upsertDependency: (item: AssetDependency) =>
    invoke<WorkspaceBundle>("upsert_dependency", { item }),
  upsertEvidence: (item: EvidenceRecord) =>
    invoke<WorkspaceBundle>("upsert_evidence", { item }),
  upsertClaim: (item: EvidenceClaim) => invoke<WorkspaceBundle>("upsert_claim", { item }),
  upsertAssessment: (item: ObsolescenceAssessment) =>
    invoke<WorkspaceBundle>("upsert_assessment", { item }),
  createNewAssessmentVersion: (assessmentId: string) =>
    invoke<WorkspaceBundle>("create_new_assessment_version", { assessmentId }),
  upsertConsideration: (item: ConsiderationItem) =>
    invoke<WorkspaceBundle>("upsert_consideration", { item }),
  upsertResolutionOption: (item: ResolutionOption) =>
    invoke<WorkspaceBundle>("upsert_resolution_option", { item }),
  saveScoringConfig: (config: ScoringConfig) =>
    invoke<WorkspaceBundle>("save_scoring_config", { config }),
  upsertDecision: (item: GovernanceDecision) =>
    invoke<WorkspaceBundle>("upsert_decision", { item }),
  signDecision: (decisionId: string, signedBy: string, status: string) =>
    invoke<WorkspaceBundle>("sign_decision", { decisionId, signedBy, status }),
  upsertAction: (item: InterventionAction) =>
    invoke<WorkspaceBundle>("upsert_action", { item }),
  approveDecisionFunding: (decisionId: string, approvedBy: string) =>
    invoke<WorkspaceBundle>("approve_decision_funding", { decisionId, approvedBy }),
  completeTriggeredReview: (id: string, reviewedBy: string, reviewNotes: string) =>
    invoke<WorkspaceBundle>("complete_triggered_review", {
      id,
      reviewedBy,
      reviewNotes,
    }),
  triggerManualReview: (
    triggerReason: string,
    reviewType: string,
    targetType: string,
    targetId: string,
    targetLabel: string,
  ) =>
    invoke<WorkspaceBundle>("trigger_manual_review", {
      triggerReason,
      reviewType,
      targetType,
      targetId,
      targetLabel,
    }),
  saveOmpPolicy: (policy: OmpPolicy) =>
    invoke<WorkspaceBundle>("save_omp_policy", { policy }),

  upsertMethodology: (item: MethodologyVersion) =>
    invoke<WorkspaceBundle>("upsert_methodology", { item }),
  upsertRegSource: (item: RegulatorySource) =>
    invoke<WorkspaceBundle>("upsert_reg_source", { item }),
  queueRegUpdate: (regSourceId: string, proposedChange: string, sourceRef: string) =>
    invoke<WorkspaceBundle>("queue_reg_update", {
      regSourceId,
      proposedChange,
      sourceRef,
    }),
  resolveRegUpdate: (id: string, status: string) =>
    invoke<WorkspaceBundle>("resolve_reg_update", { id, status }),
  upsertRegApplicability: (item: RegulatoryApplicability) =>
    invoke<WorkspaceBundle>("upsert_reg_applicability", { item }),

  upsertMeetingMinute: (item: MeetingMinute) =>
    invoke<WorkspaceBundle>("upsert_meeting_minute", { item }),
  searchMeetingMinutesBm25: (query: string) =>
    invoke<MeetingSearchResult[]>("search_meeting_minutes_bm25", { query }),

  runCnsAiChallenge: (mode: AiMode, targetAssetId: string | null) =>
    invoke<WorkspaceBundle>("run_cns_ai_challenge", { mode, targetAssetId }),
  updateAiDisposition: (id: string, disposition: string, rationale: string) =>
    invoke<WorkspaceBundle>("update_ai_disposition", { id, disposition, rationale }),
  deleteAiObservation: (id: string) =>
    invoke<WorkspaceBundle>("delete_ai_observation", { id }),
  clearAiObservations: () => invoke<WorkspaceBundle>("clear_ai_observations"),

  exportReportFile: (destPath: string, reportTitle: string, content: string) =>
    invoke<string>("export_report_file", { destPath, reportTitle, content }),

  getSettings: () => invoke<AppSettings>("get_settings"),
  saveSettings: (payload: {
    provider: string;
    geminiModel: string;
    lmStudioUrl: string;
    lmStudioModel: string;
    strictOffline: boolean;
    activeRole: string;
    geminiApiKey?: string;
  }) => invoke<AppSettings>("save_settings", { payload }),

  createBackup: () => invoke<BackupInfo>("create_backup"),
  listBackups: () => invoke<BackupInfo[]>("list_backups"),

  listPortfolios: () => invoke<PortfolioRegistry>("list_portfolios"),
  switchPortfolio: (portfolioId: string) =>
    invoke<WorkspaceBundle>("switch_portfolio", { portfolioId }),
  createBlankPortfolio: (payload: BlankPortfolioWizardPayload) =>
    invoke<WorkspaceBundle>("create_blank_portfolio", { payload }),
  deletePortfolio: (portfolioId: string) =>
    invoke<WorkspaceBundle>("delete_portfolio", { portfolioId }),
};
