use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CnsDomainDef {
    pub id: String,
    pub name: String,
    pub parent_group: String, // e.g., "Communication" | "Navigation" | "Surveillance" | "Supporting Infrastructure"
    pub description: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CnsLocation {
    pub id: String,
    pub code: String,
    pub name: String,
    pub location_type: String, // "Control Centre" | "Airport" | "Radar Site" | "Main A/G Site" | "Fallback A/G Site" | "Adjacent FIR" | "Network Node"
    pub region: String,
    pub latitude: Option<f64>,
    pub longitude: Option<f64>,
    pub altitude_m: Option<f64>,
    pub notes: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OrphanReviewItem {
    pub id: String,
    pub asset_id: String,
    pub reason: String,
    pub status: String, // "Pending Review" | "Resolved"
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EquipmentType {
    pub id: String,
    pub code: String,
    pub name: String,
    pub manufacturer: String,
    pub model: String,
    pub cns_domain: String,
    pub hardware_rev: String,
    pub software_version: String,
    pub design_authority: String,
    pub conformity_route: String,
    pub lifecycle_status: String,
    pub end_of_sale_date: String,
    pub end_of_support_date: String,
    pub spares_status: String,
    pub repair_status: String,
    pub lead_time_months: i32,
    pub notes: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CnsAsset {
    pub id: String,
    pub code: String,
    pub name: String,
    pub description: String,
    pub hierarchy_level: String,
    pub cns_domain: String,
    #[serde(default)]
    pub equipment_type_id: Option<String>,
    pub parent_id: Option<String>,
    pub location_ids: Vec<String>,
    pub location: String,
    pub operational_function: String,
    pub manufacturer: String,
    pub model: String,
    pub hardware_rev: String,
    pub software_version: String,
    pub operational_criticality: String,
    pub redundancy: String,
    pub degraded_mode: String,
    pub operational_owner: String,
    pub engineering_owner: String,
    pub conformity_route: String,
    pub certificate_ref: String,
    pub design_authority: String,
    pub lifecycle_status: String,
    pub end_of_sale_date: String,
    pub end_of_support_date: String,
    pub spares_status: String,
    pub repair_status: String,
    pub lead_time_months: i32,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssetDependency {
    pub id: String,
    pub source_asset_id: String,
    pub target_asset_id: String,
    pub relationship_type: String,
    pub confirmed_by: String,
    pub notes: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AttachedFile {
    pub id: String,
    pub target_type: String, // "evidence" | "asset" | "decision" | "action" | "minute"
    pub target_id: String,
    pub original_filename: String,
    pub stored_path: String,
    pub sha256_hash: String,
    pub size_bytes: u64,
    pub file_ext: String,
    pub extracted_preview: String,
    pub uploaded_by: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EvidenceRecord {
    pub id: String,
    pub title: String,
    pub description: String,
    pub evidence_type: String,
    pub originating_org: String,
    pub pub_date: String,
    pub source_authority: String,
    pub verification_status: String,
    pub temporal_validity: String,
    pub sha256_hash: String,
    pub file_ref: String,
    pub extracted_text: String,
    pub reviewer: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EvidenceClaim {
    pub id: String,
    pub evidence_id: String,
    pub asset_id: Option<String>,
    pub claim_text: String,
    pub verified: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ObsolescenceAssessment {
    pub id: String,
    pub asset_id: String,
    #[serde(default)]
    pub equipment_type_id: Option<String>,
    pub version: i32,
    pub lifecycle_status: String,
    pub exposure_level: String,
    pub intervention_horizon: String,
    pub c_score: i32,
    pub e_score: i32,
    pub t_score: i32,
    pub m_score: i32,
    pub r_index: i32,
    pub manufacturer_notes: String,
    pub maintainability_notes: String,
    pub operational_notes: String,
    pub safety_notes: String,
    pub security_notes: String,
    pub regulatory_notes: String,
    pub economic_notes: String,
    pub assessor: String,
    pub approval_state: String, // "Draft" | "Under Review" | "Approved" | "Superseded"
    pub content_hash: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConsiderationItem {
    pub id: String,
    pub asset_id: Option<String>,
    #[serde(default)]
    pub equipment_type_ids: Vec<String>,
    pub domain: String,
    pub consideration_type: String,
    pub description: String,
    pub consequence: String,
    pub controls: String,
    pub owner: String,
    pub status: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResolutionOption {
    pub id: String,
    pub asset_id: String,
    #[serde(default)]
    pub equipment_type_ids: Vec<String>,
    #[serde(default)]
    pub impacted_asset_ids: Vec<String>,
    pub title: String,
    pub strategy_type: String,
    pub description: String,
    pub design_auth_implications: String,
    pub regulatory_implications: String,
    pub safety_requirements: String,
    pub cybersecurity_implications: String,
    // 9 deterministic lifecycle cost categories (€k)
    pub continued_support_cost: f64,
    pub maintenance_cost: f64,
    pub spare_parts_cost: f64,
    pub mitigation_cost: f64,
    pub replacement_cost: f64,
    pub transition_cost: f64,
    pub training_cost: f64,
    pub decommissioning_cost: f64,
    pub residual_support_cost: f64,
    pub duration_months: i32,
    pub residual_exposure: String,
    pub criteria_scores_json: String,
    pub pros: String,
    pub cons: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EvaluationCriterion {
    pub id: String,
    pub name: String,
    pub weight: f64,
    pub description: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoringConfig {
    pub c_weight: f64,
    pub e_weight: f64,
    pub t_weight: f64,
    pub m_weight: f64,
    pub formula_mode: String, // "product" | "weighted_sum"
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TriggeredReview {
    pub id: String,
    pub trigger_reason: String,
    pub review_type: String, // "Lifecycle Exposure" | "Periodic Assessment" | "Regulatory Update" | "Post-Intervention" | "Periodic OMP"
    pub target_type: String, // "asset" | "assessment" | "decision" | "reg_source" | "omp"
    pub target_id: String,
    pub target_label: String,
    pub status: String, // "Pending" | "Completed"
    pub reviewed_by: String,
    pub review_notes: String,
    pub verified_record_present: bool,
    pub completed_at: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OmpPolicy {
    pub cadence_months: i32,
    pub scope: String,
    pub owner: String,
    pub last_reviewed: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GovernanceDecision {
    pub id: String,
    pub title: String,
    pub asset_id: Option<String>,
    #[serde(default)]
    pub equipment_type_ids: Vec<String>,
    #[serde(default)]
    pub impacted_asset_ids: Vec<String>,
    pub owner: String,
    pub approver_role: String,
    pub decision_required: String,
    pub options_summary: String,
    pub constraints_assumptions: String,
    pub selected_decision: String,
    pub rationale: String,
    pub dissenting_views: String,
    pub residual_exposure: String,
    pub conditions: String,
    pub status: String,
    pub signed_by: String,
    pub signed_at: Option<String>,
    pub seal_hash: Option<String>,
    pub funding_approved_by: String,
    pub funding_approved_at: Option<String>,
    pub pinned_refs_json: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActionAssetDeployment {
    pub id: String,
    pub action_id: String,
    pub asset_id: String,
    pub status: String, // "Pending" | "In Progress" | "Deployed & Verified" | "Not Applicable"
    pub verified_by: String,
    pub verified_at: Option<String>,
    pub verification_evidence: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InterventionAction {
    pub id: String,
    pub decision_id: Option<String>,
    pub asset_id: Option<String>,
    #[serde(default)]
    pub equipment_type_ids: Vec<String>,
    #[serde(default)]
    pub deployments: Vec<ActionAssetDeployment>,
    pub description: String,
    pub responsible_person: String,
    pub due_date: String,
    pub budget_k: f64,
    pub status: String,
    pub verification_evidence: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MethodologyVersion {
    pub id: String,
    pub reference: String,
    pub edition: String,
    pub application: String,
    pub criteria_json: String,
    pub internal_guidance: String,
    pub version_num: i32,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RegulatorySource {
    pub id: String,
    pub citation: String,
    pub title: String,
    pub category: String,
    pub version_date: String,
    pub scope_summary: String,
    pub version_num: i32,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RegUpdateQueueItem {
    pub id: String,
    pub reg_source_id: String,
    pub proposed_change: String,
    pub source_ref: String,
    pub status: String, // "Pending Review" | "Accepted" | "Rejected"
    pub reviewed_by: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RegulatoryApplicability {
    pub id: String,
    pub reg_source_id: String,
    pub article_ref: String,
    pub asset_id: Option<String>,
    pub responsible_function: String,
    pub status: String,
    pub notes: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MeetingMinute {
    pub id: String,
    pub template_type: String, // "Obsolescence Review Board (ORB)" | "Safety & Regulatory Change" | "Design Authority & Supplier" | "Executive Portfolio Governance"
    pub title: String,
    pub meeting_date: String,
    pub attendees: String,
    pub linked_asset_ids: String,
    pub agenda: String,
    pub discussion_notes: String,
    pub decisions_summary: String,
    pub actions_summary: String,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MeetingSearchResult {
    pub minute: MeetingMinute,
    pub score: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiObservation {
    pub id: String,
    pub mode: String,
    pub target_asset_id: Option<String>,
    pub observation: String,
    pub why_it_matters: String,
    pub relevant_record: String,
    pub unknown_gap: String,
    pub question: String,
    pub suggested_investigation: String,
    pub potential_impact: String,
    pub disposition: String,
    pub disposition_rationale: String,
    pub model_used: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditEvent {
    pub id: String,
    pub actor: String,
    pub actor_type: String,
    pub action: String,
    pub target_record: String,
    pub details: String,
    pub content_hash: String,
    pub prev_hash: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceBundle {
    pub cns_domains: Vec<CnsDomainDef>,
    pub locations: Vec<CnsLocation>,
    pub assets: Vec<CnsAsset>,
    pub orphan_review_queue: Vec<OrphanReviewItem>,
    pub dependencies: Vec<AssetDependency>,
    pub attachments: Vec<AttachedFile>,
    pub evidence: Vec<EvidenceRecord>,
    pub claims: Vec<EvidenceClaim>,
    pub assessments: Vec<ObsolescenceAssessment>,
    pub considerations: Vec<ConsiderationItem>,
    pub resolution_options: Vec<ResolutionOption>,
    pub evaluation_criteria: Vec<EvaluationCriterion>,
    pub scoring_config: ScoringConfig,
    pub decisions: Vec<GovernanceDecision>,
    pub actions: Vec<InterventionAction>,
    pub methodologies: Vec<MethodologyVersion>,
    pub reg_sources: Vec<RegulatorySource>,
    pub reg_update_queue: Vec<RegUpdateQueueItem>,
    pub reg_applicability: Vec<RegulatoryApplicability>,
    pub meeting_minutes: Vec<MeetingMinute>,
    pub equipment_types: Vec<EquipmentType>,
    pub triggered_reviews: Vec<TriggeredReview>,
    pub omp_policy: OmpPolicy,
    pub ai_observations: Vec<AiObservation>,
    pub audit_events: Vec<AuditEvent>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub provider: String,
    pub gemini_model: String,
    pub lm_studio_url: String,
    pub lm_studio_model: String,
    pub strict_offline: bool,
    pub active_role: String,
    pub has_gemini_key: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSettingsPayload {
    pub provider: String,
    pub gemini_model: String,
    pub lm_studio_url: String,
    pub lm_studio_model: String,
    pub strict_offline: bool,
    pub active_role: String,
    pub gemini_api_key: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupInfo {
    pub filename: String,
    pub path: String,
    pub size_bytes: u64,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PortfolioInfo {
    pub id: String,
    pub name: String,
    pub organisation: String,
    pub description: String,
    pub db_file: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PortfolioRegistry {
    pub active_portfolio_id: String,
    pub portfolios: Vec<PortfolioInfo>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BlankPortfolioWizardPayload {
    pub name: String,
    pub organisation: String,
    pub description: String,
    pub omp_owner: String,
    pub omp_cadence_months: i32,
    pub omp_scope: String,
    pub domains: Vec<CnsDomainDef>,
    pub first_location: Option<CnsLocation>,
    pub first_equipment_type: Option<EquipmentType>,
    pub first_asset: Option<CnsAsset>,
}
