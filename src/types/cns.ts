export type NavSection =
  | "dashboard"
  | "portfolio"
  | "graph3d"
  | "evidence"
  | "assessments"
  | "considerations"
  | "resolution"
  | "actions"
  | "minutes"
  | "reports"
  | "library"
  | "admin";

export type AiMode =
  | "evidence_challenge"
  | "lifecycle_challenge"
  | "safety_operational_challenge"
  | "regulatory_da_challenge"
  | "mitigation_challenge"
  | "hostile_fair_review";

export interface CnsDomainDef {
  id: string;
  name: string;
  parentGroup: string;
  description: string;
  createdAt: string;
}

export interface CnsLocation {
  id: string;
  code: string;
  name: string;
  locationType: string;
  region: string;
  latitude: number | null;
  longitude: number | null;
  altitudeM: number | null;
  notes: string;
  createdAt: string;
}

export interface OrphanReviewItem {
  id: string;
  assetId: string;
  reason: string;
  status: string;
  createdAt: string;
}

export interface EquipmentType {
  id: string;
  code: string;
  name: string;
  manufacturer: string;
  model: string;
  cnsDomain: string;
  hardwareRev: string;
  softwareVersion: string;
  designAuthority: string;
  conformityRoute: string;
  lifecycleStatus: string;
  endOfSaleDate: string;
  endOfSupportDate: string;
  sparesStatus: string;
  repairStatus: string;
  leadTimeMonths: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CnsAsset {
  id: string;
  code: string;
  name: string;
  description: string;
  hierarchyLevel: string;
  cnsDomain: string;
  equipmentTypeId: string | null;
  parentId: string | null;
  locationIds: string[];
  location: string;
  operationalFunction: string;
  manufacturer: string;
  model: string;
  hardwareRev: string;
  softwareVersion: string;
  operationalCriticality: string;
  redundancy: string;
  degradedMode: string;
  operationalOwner: string;
  engineeringOwner: string;
  conformityRoute: string;
  certificateRef: string;
  designAuthority: string;
  lifecycleStatus: string;
  endOfSaleDate: string;
  endOfSupportDate: string;
  sparesStatus: string;
  repairStatus: string;
  leadTimeMonths: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssetDependency {
  id: string;
  sourceAssetId: string;
  targetAssetId: string;
  relationshipType: string;
  confirmedBy: string;
  notes: string;
  createdAt: string;
}

export interface AttachedFile {
  id: string;
  targetType: string;
  targetId: string;
  originalFilename: string;
  storedPath: string;
  sha256Hash: string;
  sizeBytes: number;
  fileExt: string;
  extractedPreview: string;
  uploadedBy: string;
  createdAt: string;
}

export interface EvidenceRecord {
  id: string;
  title: string;
  description: string;
  evidenceType: string;
  originatingOrg: string;
  pubDate: string;
  sourceAuthority: string;
  verificationStatus: string;
  temporalValidity: string;
  sha256Hash: string;
  fileRef: string;
  extractedText: string;
  reviewer: string;
  createdAt: string;
}

export interface EvidenceClaim {
  id: string;
  evidenceId: string;
  assetId: string | null;
  claimText: string;
  verified: boolean;
  createdAt: string;
}

export interface ObsolescenceAssessment {
  id: string;
  assetId: string;
  equipmentTypeId: string | null;
  version: number;
  lifecycleStatus: string;
  exposureLevel: string;
  interventionHorizon: string;
  cScore: number;
  eScore: number;
  tScore: number;
  mScore: number;
  rIndex: number;
  manufacturerNotes: string;
  maintainabilityNotes: string;
  operationalNotes: string;
  safetyNotes: string;
  securityNotes: string;
  regulatoryNotes: string;
  economicNotes: string;
  assessor: string;
  approvalState: string;
  contentHash: string | null;
  updatedAt: string;
}

export interface ConsiderationItem {
  id: string;
  assetId: string | null;
  equipmentTypeIds: string[];
  domain: string;
  considerationType: string;
  description: string;
  consequence: string;
  controls: string;
  owner: string;
  status: string;
  createdAt: string;
}

export interface ResolutionOption {
  id: string;
  assetId: string;
  equipmentTypeIds: string[];
  impactedAssetIds: string[];
  title: string;
  strategyType: string;
  description: string;
  designAuthImplications: string;
  regulatoryImplications: string;
  safetyRequirements: string;
  cybersecurityImplications: string;
  continuedSupportCost: number;
  maintenanceCost: number;
  sparePartsCost: number;
  mitigationCost: number;
  replacementCost: number;
  transitionCost: number;
  trainingCost: number;
  decommissioningCost: number;
  residualSupportCost: number;
  durationMonths: number;
  residualExposure: string;
  criteriaScoresJson: string;
  pros: string;
  cons: string;
  createdAt: string;
}

export interface EvaluationCriterion {
  id: string;
  name: string;
  weight: number;
  description: string;
}

export interface ScoringConfig {
  cWeight: number;
  eWeight: number;
  tWeight: number;
  mWeight: number;
  formulaMode: "product" | "weighted_sum";
  updatedAt: string;
}

export interface GovernanceDecision {
  id: string;
  title: string;
  assetId: string | null;
  equipmentTypeIds: string[];
  impactedAssetIds: string[];
  owner: string;
  approverRole: string;
  decisionRequired: string;
  optionsSummary: string;
  constraintsAssumptions: string;
  selectedDecision: string;
  rationale: string;
  dissentingViews: string;
  residualExposure: string;
  conditions: string;
  status: string;
  signedBy: string;
  signedAt: string | null;
  sealHash: string | null;
  fundingApprovedBy: string;
  fundingApprovedAt: string | null;
  pinnedRefsJson: string;
  updatedAt: string;
}

export interface ActionAssetDeployment {
  id: string;
  actionId: string;
  assetId: string;
  status: string;
  verifiedBy: string;
  verifiedAt: string | null;
  verificationEvidence: string;
}

export interface InterventionAction {
  id: string;
  decisionId: string | null;
  assetId: string | null;
  equipmentTypeIds: string[];
  deployments: ActionAssetDeployment[];
  description: string;
  responsiblePerson: string;
  dueDate: string;
  budgetK: number;
  status: string;
  verificationEvidence: string;
  createdAt: string;
}

export interface MethodologyVersion {
  id: string;
  reference: string;
  edition: string;
  application: string;
  criteriaJson: string;
  internalGuidance: string;
  versionNum: number;
  updatedAt: string;
}

export interface RegulatorySource {
  id: string;
  citation: string;
  title: string;
  category: string;
  versionDate: string;
  scopeSummary: string;
  versionNum: number;
  updatedAt: string;
}

export interface RegUpdateQueueItem {
  id: string;
  regSourceId: string;
  proposedChange: string;
  sourceRef: string;
  status: string;
  reviewedBy: string;
  createdAt: string;
}

export interface RegulatoryApplicability {
  id: string;
  regSourceId: string;
  articleRef: string;
  assetId: string | null;
  responsibleFunction: string;
  status: string;
  notes: string;
  updatedAt: string;
}

export interface MeetingMinute {
  id: string;
  templateType: string;
  title: string;
  meetingDate: string;
  attendees: string;
  linkedAssetIds: string;
  agenda: string;
  discussionNotes: string;
  decisionsSummary: string;
  actionsSummary: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingSearchResult {
  minute: MeetingMinute;
  score: number;
}

export interface AiObservation {
  id: string;
  mode: string;
  targetAssetId: string | null;
  observation: string;
  whyItMatters: string;
  relevantRecord: string;
  unknownGap: string;
  question: string;
  suggestedInvestigation: string;
  potentialImpact: string;
  disposition: string;
  dispositionRationale: string;
  modelUsed: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actor: string;
  actorType: "human" | "ai_assistant" | "system";
  action: string;
  targetRecord: string;
  details: string;
  contentHash: string;
  prevHash: string;
  createdAt: string;
}

export interface TriggeredReview {
  id: string;
  triggerReason: string;
  reviewType: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  status: "Pending" | "Completed";
  reviewedBy: string;
  reviewNotes: string;
  verifiedRecordPresent: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface OmpPolicy {
  cadenceMonths: number;
  scope: string;
  owner: string;
  lastReviewed: string;
}

export interface WorkspaceBundle {
  cnsDomains: CnsDomainDef[];
  locations: CnsLocation[];
  assets: CnsAsset[];
  orphanReviewQueue: OrphanReviewItem[];
  dependencies: AssetDependency[];
  attachments: AttachedFile[];
  evidence: EvidenceRecord[];
  claims: EvidenceClaim[];
  assessments: ObsolescenceAssessment[];
  considerations: ConsiderationItem[];
  resolutionOptions: ResolutionOption[];
  evaluationCriteria: EvaluationCriterion[];
  scoringConfig: ScoringConfig;
  decisions: GovernanceDecision[];
  actions: InterventionAction[];
  methodologies: MethodologyVersion[];
  regSources: RegulatorySource[];
  regUpdateQueue: RegUpdateQueueItem[];
  regApplicability: RegulatoryApplicability[];
  meetingMinutes: MeetingMinute[];
  equipmentTypes: EquipmentType[];
  triggeredReviews: TriggeredReview[];
  ompPolicy: OmpPolicy;
  aiObservations: AiObservation[];
  auditEvents: AuditEvent[];
}

export interface AppSettings {
  provider: "gemini" | "lm_studio";
  geminiModel: string;
  lmStudioUrl: string;
  lmStudioModel: string;
  strictOffline: boolean;
  activeRole: string;
  hasGeminiKey: boolean;
}

export interface BackupInfo {
  filename: string;
  path: string;
  sizeBytes: number;
  createdAt: string;
}

export interface PortfolioInfo {
  id: string;
  name: string;
  organisation: string;
  description: string;
  dbFile: string;
  createdAt: string;
}

export interface PortfolioRegistry {
  activePortfolioId: string;
  portfolios: PortfolioInfo[];
}

export interface BlankPortfolioWizardPayload {
  name: string;
  organisation: string;
  description: string;
  ompOwner: string;
  ompCadenceMonths: number;
  ompScope: string;
  domains: CnsDomainDef[];
  firstLocation: CnsLocation | null;
  firstEquipmentType: EquipmentType | null;
  firstAsset: CnsAsset | null;
}
