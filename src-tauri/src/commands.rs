use crate::backup;
use crate::db::Database;
use crate::gemini;
use crate::lm_studio;
use crate::models::{
    AppSettings, AssetDependency, AttachedFile, BackupInfo, BlankPortfolioWizardPayload,
    CnsAsset, CnsDomainDef, CnsLocation, ConsiderationItem, EquipmentType, EvidenceClaim,
    EvidenceRecord, GovernanceDecision, InterventionAction, MeetingMinute, MeetingSearchResult,
    MethodologyVersion, ObsolescenceAssessment, OmpPolicy, PortfolioInfo, PortfolioRegistry,
    RegUpdateQueueItem, RegulatoryApplicability, RegulatorySource, ResolutionOption,
    SaveSettingsPayload, ScoringConfig, WorkspaceBundle,
};
use crate::orchestrator;
use crate::sample_syldavia;
use crate::security;
use chrono::Utc;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::State;
use uuid::Uuid;

pub struct AppState {
    pub db: Mutex<Database>,
    pub data_dir: PathBuf,
}

pub fn load_or_init_registry(data_dir: &Path) -> Result<PortfolioRegistry, String> {
    std::fs::create_dir_all(data_dir).map_err(|e| e.to_string())?;
    let reg_path = data_dir.join("portfolios.json");
    if reg_path.exists() {
        let raw = std::fs::read_to_string(&reg_path).map_err(|e| e.to_string())?;
        if let Ok(reg) = serde_json::from_str::<PortfolioRegistry>(&raw) {
            if !reg.portfolios.is_empty() {
                return Ok(reg);
            }
        }
    }
    let reg = PortfolioRegistry {
        active_portfolio_id: "default".to_string(),
        portfolios: vec![PortfolioInfo {
            id: "default".to_string(),
            name: "Default Portfolio".to_string(),
            organisation: "ANSP".to_string(),
            description: "Primary CNS Lifecycle Assurance workspace".to_string(),
            db_file: "cns_assurance.sqlite".to_string(),
            created_at: Utc::now().to_rfc3339(),
        }],
    };
    save_registry(data_dir, &reg)?;
    Ok(reg)
}

fn save_registry(data_dir: &Path, reg: &PortfolioRegistry) -> Result<(), String> {
    let reg_path = data_dir.join("portfolios.json");
    let json = serde_json::to_string_pretty(reg).map_err(|e| e.to_string())?;
    std::fs::write(&reg_path, json).map_err(|e| e.to_string())?;
    Ok(())
}

fn copy_user_settings(from_db: &Database, to_db: &Database) {
    for key in [
        "provider",
        "gemini_model",
        "lm_studio_url",
        "lm_studio_model",
        "strict_offline",
        "active_role",
        "gemini_api_key",
    ] {
        if to_db.get_setting(key).is_none() {
            if let Some(val) = from_db.get_setting(key) {
                let _ = to_db.set_setting(key, &val);
            }
        }
    }
}

fn require_write_role(db: &Database) -> Result<String, String> {
    let role = db
        .get_setting("active_role")
        .unwrap_or_else(|| "CNS engineer".to_string());
    if role == "Auditor / assurance reviewer" {
        return Err(
            "RBAC Denied: 'Auditor / assurance reviewer' has read-only access and cannot modify records."
                .to_string(),
        );
    }
    Ok(role)
}

async fn call_ai(
    settings: &AppSettings,
    system_prompt: &str,
    user_prompt: &str,
) -> Result<(String, String), String> {
    if settings.strict_offline || settings.provider == "lm_studio" {
        let out = lm_studio::chat_completion(
            &settings.lm_studio_url,
            &settings.lm_studio_model,
            system_prompt,
            user_prompt,
        )
        .await?;
        return Ok((out, format!("lm_studio:{}", settings.lm_studio_model)));
    }

    let api_key = security::get_gemini_api_key().ok_or_else(|| {
        "Gemini API key not configured. Open Settings to enter your key or switch to Local LM Studio."
            .to_string()
    })?;

    let out =
        gemini::generate_content(&api_key, &settings.gemini_model, system_prompt, user_prompt)
            .await?;
    Ok((out, format!("gemini:{}", settings.gemini_model)))
}

#[tauri::command]
pub fn get_workspace_bundle(state: State<AppState>) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn attach_original_file(
    state: State<AppState>,
    target_type: String,
    target_id: String,
    source_path: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;

    let src = Path::new(&source_path);
    let bytes = std::fs::read(src).map_err(|e| format!("Failed to read file '{}': {}", source_path, e))?;
    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let sha = hex::encode(hasher.finalize());

    let orig_name = src
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("attachment")
        .to_string();
    let ext = src
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_lowercase();

    let dest_filename = format!("{}_{}", &sha[..12], orig_name);
    let dest_path = db.files_dir.join(&dest_filename);
    std::fs::write(&dest_path, &bytes).map_err(|e| format!("Failed to store file: {}", e))?;

    let extracted_preview = if ["txt", "md", "csv", "json", "log"].contains(&ext.as_str()) {
        String::from_utf8_lossy(&bytes)
            .chars()
            .take(1200)
            .collect::<String>()
    } else {
        format!("[Binary {} file preserved unchanged — {} bytes]", ext.to_uppercase(), bytes.len())
    };

    let att = AttachedFile {
        id: Uuid::new_v4().to_string(),
        target_type: target_type.clone(),
        target_id: target_id.clone(),
        original_filename: orig_name.clone(),
        stored_path: dest_path.to_string_lossy().to_string(),
        sha256_hash: sha.clone(),
        size_bytes: bytes.len() as u64,
        file_ext: ext,
        extracted_preview,
        uploaded_by: role.clone(),
        created_at: Utc::now().to_rfc3339(),
    };

    db.insert_attachment(&att)?;
    db.log_audit(
        &role,
        "human",
        "ORIGINAL_FILE_ATTACHED",
        &format!("{}:{}", target_type, target_id),
        &format!("Attached '{}' ({} bytes) unchanged", orig_name, bytes.len()),
        &sha,
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_cns_domain(
    state: State<AppState>,
    item: CnsDomainDef,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_cns_domain(&item)?;
    db.log_audit(
        &role,
        "human",
        "CNS_DOMAIN_UPSERTED",
        &item.name,
        &format!("Domain '{}' under '{}'", item.name, item.parent_group),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_cns_location(
    state: State<AppState>,
    item: CnsLocation,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_cns_location(&item)?;
    db.log_audit(
        &role,
        "human",
        "CNS_LOCATION_UPSERTED",
        &item.code,
        &format!("Location '{}' ({})", item.name, item.location_type),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn delete_cns_domain(state: State<AppState>, id: String) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    let (name, count) = db.delete_cns_domain(&id)?;
    db.log_audit(
        &role,
        "human",
        "CNS_DOMAIN_DELETED",
        &name,
        &format!("Deleted domain '{}'; {} asset(s) orphaned to review queue", name, count),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn delete_cns_location(state: State<AppState>, id: String) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    let (code, count) = db.delete_cns_location(&id)?;
    db.log_audit(
        &role,
        "human",
        "CNS_LOCATION_DELETED",
        &code,
        &format!("Deleted location '{}'; {} asset(s) placed in review queue", code, count),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn delete_asset(state: State<AppState>, id: String) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.delete_asset(&id)?;
    db.log_audit(
        &role,
        "human",
        "ASSET_DELETED",
        &id,
        "Removed asset from register",
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn resolve_orphan_review(state: State<AppState>, id: String) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.resolve_orphan_review(&id)?;
    db.log_audit(
        &role,
        "human",
        "ORPHAN_REVIEW_RESOLVED",
        &id,
        "Marked orphaned asset review item as resolved",
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_equipment_type(
    state: State<AppState>,
    item: EquipmentType,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_equipment_type(&item)?;
    if item.lifecycle_status.contains("End of support")
        || item.lifecycle_status.contains("Unsupported")
        || item.lifecycle_status.contains("No viable")
    {
        db.insert_triggered_review_if_absent(
            &format!("Equipment type lifecycle status is '{}'", item.lifecycle_status),
            "Lifecycle Exposure",
            "equipment_type",
            &item.id,
            &format!("{} — {}", item.code, item.name),
        )?;
    }
    db.log_audit(
        &role,
        "human",
        "EQUIPMENT_TYPE_UPSERTED",
        &item.code,
        &format!("Equipment Type '{}' [{}] ({})", item.name, item.cns_domain, item.lifecycle_status),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn delete_equipment_type(state: State<AppState>, id: String) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.delete_equipment_type(&id)?;
    db.log_audit(
        &role,
        "human",
        "EQUIPMENT_TYPE_DELETED",
        &id,
        "Removed equipment type from register",
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_asset(state: State<AppState>, item: CnsAsset) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_asset(&item)?;
    db.log_audit(
        &role,
        "human",
        "ASSET_UPSERTED",
        &item.code,
        &format!("Deployed Asset '{}' [{}] ({})", item.name, item.cns_domain, item.lifecycle_status),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_dependency(
    state: State<AppState>,
    item: AssetDependency,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_dependency(&item)?;
    db.log_audit(
        &role,
        "human",
        "DEPENDENCY_CONFIRMED",
        &item.source_asset_id,
        &format!("Confirmed '{}' -> {}", item.relationship_type, item.target_asset_id),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_evidence(
    state: State<AppState>,
    mut item: EvidenceRecord,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    if item.sha256_hash.trim().is_empty() {
        let basis = format!("{}|{}|{}", item.title, item.originating_org, item.extracted_text);
        item.sha256_hash = orchestrator::compute_sha256_str(&basis);
    }
    db.upsert_evidence(&item)?;
    db.log_audit(
        &role,
        "human",
        "EVIDENCE_RECORDED",
        &item.id,
        &format!(
            "Evidence '{}' [authority: {}, verification: {}]",
            item.title, item.source_authority, item.verification_status
        ),
        &item.sha256_hash,
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_claim(
    state: State<AppState>,
    item: EvidenceClaim,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_claim(&item)?;
    db.log_audit(
        &role,
        "human",
        "CLAIM_LINKED",
        &item.evidence_id,
        &format!("Claim: '{}' (verified: {})", item.claim_text, item.verified),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_assessment(
    state: State<AppState>,
    mut item: ObsolescenceAssessment,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    if role == "Procurement" || role == "Finance" {
        return Err(format!(
            "RBAC Denied: Role '{}' may contribute commercial/cost data but cannot alter technical obsolescence assessments.",
            role
        ));
    }
    item.r_index = db.compute_r_index(item.c_score, item.e_score, item.t_score, item.m_score);
    let hash = orchestrator::compute_sha256_str(&serde_json::to_string(&item).unwrap_or_default());
    item.content_hash = Some(hash.clone());
    db.upsert_assessment(&item)?;
    if item.exposure_level == "Critical" || item.exposure_level == "High" {
        db.insert_triggered_review_if_absent(
            &format!("Assessment v{} flagged {} exposure (R={})", item.version, item.exposure_level, item.r_index),
            "Periodic Assessment",
            "assessment",
            &item.id,
            &format!("Assessment v{} for asset {}", item.version, item.asset_id),
        )?;
    }
    db.log_audit(
        &role,
        "human",
        "ASSESSMENT_SAVED",
        &item.asset_id,
        &format!(
            "Assessment v{} [Lifecycle: {}, Exposure: {}, R={}, State: {}]",
            item.version, item.lifecycle_status, item.exposure_level, item.r_index, item.approval_state
        ),
        &hash,
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn create_new_assessment_version(
    state: State<AppState>,
    assessment_id: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    let mut prev = db
        .get_assessment_by_id(&assessment_id)
        .ok_or_else(|| "Assessment not found".to_string())?;
    let next_version = prev.version + 1;
    prev.approval_state = "Superseded".to_string();
    db.upsert_assessment(&prev)?;

    let mut next = prev.clone();
    next.id = Uuid::new_v4().to_string();
    next.version = next_version;
    next.approval_state = "Draft".to_string();
    next.assessor = role.clone();
    next.content_hash = None;
    next.updated_at = Utc::now().to_rfc3339();
    db.upsert_assessment(&next)?;

    db.log_audit(
        &role,
        "human",
        "ASSESSMENT_VERSION_CREATED",
        &next.asset_id,
        &format!("Spawned Assessment v{} (superseding v{})", next_version, prev.version),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_consideration(
    state: State<AppState>,
    item: ConsiderationItem,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_consideration(&item)?;
    db.log_audit(
        &role,
        "human",
        "CONSIDERATION_RECORDED",
        &item.domain,
        &format!("[{}] {}", item.consideration_type, item.description),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_resolution_option(
    state: State<AppState>,
    item: ResolutionOption,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_resolution_option(&item)?;
    db.log_audit(
        &role,
        "human",
        "RESOLUTION_OPTION_ADDED",
        &item.asset_id,
        &format!("Option '{}' ({})", item.title, item.strategy_type),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn save_scoring_config(
    state: State<AppState>,
    config: ScoringConfig,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    if role != "System administrator" && role != "Obsolescence manager" {
        return Err(format!(
            "RBAC Denied: Only 'System administrator' or 'Obsolescence manager' can configure scoring weights (current: '{}').",
            role
        ));
    }
    db.save_scoring_config(&config)?;
    db.log_audit(
        &role,
        "human",
        "SCORING_CONFIG_UPDATED",
        "scoring_config",
        &format!("Mode: {}, Weights: C={} E={} T={} M={}", config.formula_mode, config.c_weight, config.e_weight, config.t_weight, config.m_weight),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_decision(
    state: State<AppState>,
    item: GovernanceDecision,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_decision(&item)?;
    db.log_audit(
        &role,
        "human",
        "DECISION_UPDATED",
        &item.id,
        &format!("Decision '{}' [status: {}]", item.title, item.status),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn sign_decision(
    state: State<AppState>,
    decision_id: String,
    signed_by: String,
    status: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    if role != "Decision authority" && role != "Executive management" && role != "System administrator" {
        return Err(format!(
            "RBAC Denied: Role '{}' does not hold approval authority to sign decisions.",
            role
        ));
    }

    let bundle = db.get_workspace_bundle()?;
    let mut dec = bundle
        .decisions
        .iter()
        .find(|d| d.id == decision_id)
        .cloned()
        .ok_or_else(|| "Decision not found".to_string())?;

    if !dec.owner.trim().is_empty() && dec.owner.trim().eq_ignore_ascii_case(signed_by.trim()) {
        return Err(
            "Segregation of Duties: The decision owner cannot be the same person who approves and seals the decision."
                .to_string(),
        );
    }

    let assessment_versions: Vec<_> = bundle
        .assessments
        .iter()
        .filter(|a| Some(&a.asset_id) == dec.asset_id.as_ref())
        .map(|a| format!("v{}:{}", a.version, a.approval_state))
        .collect();
    let reg_versions: Vec<_> = bundle
        .reg_sources
        .iter()
        .map(|r| format!("{}:v{}", r.id, r.version_num))
        .collect();
    let pinned = serde_json::json!({
        "assessmentVersions": assessment_versions,
        "regulatoryVersions": reg_versions,
        "scoringMode": bundle.scoring_config.formula_mode,
        "evidenceCount": bundle.evidence.len(),
    });
    dec.pinned_refs_json = serde_json::to_string(&pinned).unwrap_or_default();
    dec.status = status;
    dec.signed_by = signed_by.clone();
    dec.signed_at = Some(Utc::now().to_rfc3339());
    let seal = orchestrator::compute_decision_seal(&dec, &bundle);
    dec.seal_hash = Some(seal.clone());
    db.upsert_decision(&dec)?;
    db.log_audit(
        &signed_by,
        "human",
        "DECISION_SIGNED_AND_SEALED",
        &dec.id,
        &format!("Approved '{}' ({}) with pinned versions & SHA-256 seal", dec.title, role),
        &seal,
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_action(
    state: State<AppState>,
    item: InterventionAction,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    if item.status == "Completed" {
        if item.verification_evidence.trim().is_empty() {
            return Err(
                "Verification Required: Enter overall verification evidence before marking an action as Completed."
                    .to_string(),
            );
        }
        let unverified: Vec<String> = item
            .deployments
            .iter()
            .filter(|d| {
                d.status != "Not Applicable"
                    && (d.status != "Deployed & Verified"
                        || d.verification_evidence.trim().is_empty()
                        || d.verified_by.trim().is_empty())
            })
            .map(|d| d.asset_id.clone())
            .collect();
        if !unverified.is_empty() {
            return Err(format!(
                "Per-Asset Deployment Verification Required: {} impacted deployed asset(s) are not yet marked 'Deployed & Verified' with evidence and verifier.",
                unverified.len()
            ));
        }
    }
    db.upsert_action(&item)?;
    if item.status == "Completed" {
        if let Some(eq_id) = item.equipment_type_ids.first() {
            db.insert_triggered_review_if_absent(
                &format!("Remedial action '{}' completed across deployed instances — verify residual exposure", item.description),
                "Post-Intervention",
                "equipment_type",
                eq_id,
                &item.description,
            )?;
        } else {
            db.insert_triggered_review_if_absent(
                &format!("Action '{}' completed — verify residual exposure", item.description),
                "Post-Intervention",
                "action",
                &item.id,
                &item.description,
            )?;
        }
    }
    db.log_audit(
        &role,
        "human",
        "ACTION_UPDATED",
        &item.id,
        &format!("Action '{}' [status: {}]", item.description, item.status),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn approve_decision_funding(
    state: State<AppState>,
    decision_id: String,
    approved_by: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    if role != "Finance" && role != "Executive management" && role != "System administrator" {
        return Err(format!(
            "RBAC Denied: Role '{}' cannot approve funding (requires Finance, Executive management, or System administrator).",
            role
        ));
    }
    let bundle = db.get_workspace_bundle()?;
    let mut dec = bundle
        .decisions
        .iter()
        .find(|d| d.id == decision_id)
        .cloned()
        .ok_or_else(|| "Decision not found".to_string())?;
    dec.funding_approved_by = approved_by.clone();
    dec.funding_approved_at = Some(Utc::now().to_rfc3339());
    db.upsert_decision(&dec)?;
    db.log_audit(
        &approved_by,
        "human",
        "DECISION_FUNDING_APPROVED",
        &dec.id,
        &format!("Funding approved for '{}' by {} ({})", dec.title, approved_by, role),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn complete_triggered_review(
    state: State<AppState>,
    id: String,
    reviewed_by: String,
    review_notes: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let _role = require_write_role(&db)?;
    if reviewed_by.trim().is_empty() || review_notes.trim().is_empty() {
        return Err("Reviewer name and review notes are required to sign off.".to_string());
    }
    db.complete_triggered_review(&id, reviewed_by.trim(), review_notes.trim())?;
    let seal = orchestrator::compute_sha256_str(&format!("{}|{}|{}", id, reviewed_by.trim(), review_notes.trim()));
    db.log_audit(
        reviewed_by.trim(),
        "human",
        "TRIGGERED_REVIEW_SIGNED_OFF",
        &id,
        &format!("Completed review & verified target record present: {}", review_notes.trim()),
        &seal,
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn trigger_manual_review(
    state: State<AppState>,
    trigger_reason: String,
    review_type: String,
    target_type: String,
    target_id: String,
    target_label: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.insert_triggered_review_if_absent(
        &trigger_reason,
        &review_type,
        &target_type,
        &target_id,
        &target_label,
    )?;
    db.log_audit(
        &role,
        "human",
        "REVIEW_TRIGGERED",
        &target_id,
        &format!("Triggered {} review: {}", review_type, trigger_reason),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn save_omp_policy(state: State<AppState>, policy: OmpPolicy) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.save_omp_policy(&policy)?;
    db.log_audit(
        &role,
        "human",
        "OMP_POLICY_UPDATED",
        "omp_policy",
        &format!("OMP cadence {}m, owner '{}'", policy.cadence_months, policy.owner),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_methodology(
    state: State<AppState>,
    item: MethodologyVersion,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_methodology(&item)?;
    db.log_audit(
        &role,
        "human",
        "METHODOLOGY_UPDATED",
        &item.id,
        &format!("Updated {} (v{})", item.reference, item.version_num),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_reg_source(
    state: State<AppState>,
    item: RegulatorySource,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_reg_source(&item)?;
    db.log_audit(
        &role,
        "human",
        "REG_SOURCE_UPDATED",
        &item.id,
        &format!("Updated {} (v{})", item.citation, item.version_num),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn queue_reg_update(
    state: State<AppState>,
    reg_source_id: String,
    proposed_change: String,
    source_ref: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    let item = RegUpdateQueueItem {
        id: Uuid::new_v4().to_string(),
        reg_source_id: reg_source_id.clone(),
        proposed_change: proposed_change.clone(),
        source_ref,
        status: "Pending Review".to_string(),
        reviewed_by: String::new(),
        created_at: Utc::now().to_rfc3339(),
    };
    db.insert_reg_update(&item)?;
    db.log_audit(
        &role,
        "human",
        "REG_UPDATE_QUEUED",
        &reg_source_id,
        &format!("Queued regulatory update for review: {}", proposed_change),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn resolve_reg_update(
    state: State<AppState>,
    id: String,
    status: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.update_reg_update_status(&id, &status, &role)?;
    if status == "Accepted" {
        db.insert_triggered_review_if_absent(
            "Accepted regulatory update requires impact review",
            "Regulatory Update",
            "omp",
            "omp_policy",
            "Accepted Regulatory Update",
        )?;
    }
    db.log_audit(
        &role,
        "human",
        "REG_UPDATE_REVIEWED",
        &id,
        &format!("Marked queued regulatory update as '{}'", status),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_reg_applicability(
    state: State<AppState>,
    item: RegulatoryApplicability,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    if item.reg_source_id == "EU-2017-373" {
        return Err(
            "Regulation (EU) 2017/373 elements are covered in the ANSP Safety Case and should only be flagged as Considerations—never recorded as compliance evidence in this application."
                .to_string(),
        );
    }
    db.upsert_reg_applicability(&item)?;
    db.log_audit(
        &role,
        "human",
        "REG_APPLICABILITY_UPDATED",
        &item.reg_source_id,
        &format!("{} -> {}", item.article_ref, item.status),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn upsert_meeting_minute(
    state: State<AppState>,
    item: MeetingMinute,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.upsert_meeting_minute(&item)?;
    db.log_audit(
        &role,
        "human",
        "MEETING_MINUTE_SAVED",
        &item.id,
        &format!("[{}] {} ({})", item.template_type, item.title, item.meeting_date),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn search_meeting_minutes_bm25(
    state: State<AppState>,
    query: String,
) -> Result<Vec<MeetingSearchResult>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.search_meeting_minutes_bm25(&query)
}

#[tauri::command]
pub async fn run_cns_ai_challenge(
    state: State<'_, AppState>,
    mode: String,
    target_asset_id: Option<String>,
) -> Result<WorkspaceBundle, String> {
    let (bundle, settings) = {
        let db = state.db.lock().map_err(|e| e.to_string())?;
        let bundle = db.get_workspace_bundle()?;
        let settings = db.get_app_settings(security::get_gemini_api_key().is_some());
        (bundle, settings)
    };

    let model_label = if settings.strict_offline || settings.provider == "lm_studio" {
        settings.lm_studio_model.clone()
    } else {
        settings.gemini_model.clone()
    };

    let (sys, usr) = orchestrator::build_cns_ai_prompts(
        &bundle,
        &mode,
        target_asset_id.as_deref(),
        &model_label,
    );
    let (raw, model_used) = call_ai(&settings, &sys, &usr).await?;
    let obs =
        orchestrator::parse_observations_from_ai(&raw, &mode, target_asset_id, &model_used, &bundle)?;

    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.insert_ai_observations(&obs)?;
    db.log_audit(
        &model_used,
        "ai_assistant",
        "AI_CHALLENGE_GENERATED",
        &mode,
        &format!("Generated {} structured observation(s) awaiting disposition", obs.len()),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn update_ai_disposition(
    state: State<AppState>,
    id: String,
    disposition: String,
    rationale: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.update_ai_disposition(&id, &disposition, &rationale)?;
    db.log_audit(
        &role,
        "human",
        "AI_OBSERVATION_DISPOSITIONED",
        &id,
        &format!("Disposition: '{}' — {}", disposition, rationale),
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn delete_ai_observation(
    state: State<AppState>,
    id: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.delete_ai_observation(&id)?;
    db.log_audit(
        &role,
        "human",
        "AI_OBSERVATION_DELETED",
        &id,
        "Removed AI observation from review drawer",
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn clear_ai_observations(state: State<AppState>) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.clear_ai_observations()?;
    db.log_audit(
        &role,
        "human",
        "AI_OBSERVATIONS_CLEARED",
        "ai_observations",
        "Cleared all AI observations from review drawer",
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn export_report_file(
    state: State<AppState>,
    dest_path: String,
    report_title: String,
    content: String,
) -> Result<String, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let hash = orchestrator::compute_sha256_str(&content);
    std::fs::write(&dest_path, &content).map_err(|e| e.to_string())?;
    db.log_audit(
        "Assurance",
        "human",
        "REPORT_EXPORTED",
        &report_title,
        &format!("Exported frozen Markdown snapshot to {}", dest_path),
        &hash,
    )?;
    Ok(dest_path)
}

#[tauri::command]
pub fn get_settings(state: State<AppState>) -> Result<AppSettings, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    Ok(db.get_app_settings(security::get_gemini_api_key().is_some()))
}

#[tauri::command]
pub fn save_settings(
    state: State<AppState>,
    payload: SaveSettingsPayload,
) -> Result<AppSettings, String> {
    if let Some(key) = payload.gemini_api_key {
        security::set_gemini_api_key(&key)?;
    }
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.set_setting("provider", &payload.provider)?;
    db.set_setting("gemini_model", &payload.gemini_model)?;
    db.set_setting("lm_studio_url", &payload.lm_studio_url)?;
    db.set_setting("lm_studio_model", &payload.lm_studio_model)?;
    db.set_setting(
        "strict_offline",
        if payload.strict_offline { "true" } else { "false" },
    )?;
    db.set_setting("active_role", &payload.active_role)?;
    Ok(db.get_app_settings(security::get_gemini_api_key().is_some()))
}

#[tauri::command]
pub fn create_backup(state: State<AppState>) -> Result<BackupInfo, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    backup::create_verified_backup(&db.db_path, &db.backup_dir)
}

#[tauri::command]
pub fn list_backups(state: State<AppState>) -> Result<Vec<BackupInfo>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    backup::list_backups(&db.backup_dir)
}

#[tauri::command]
pub fn load_sample_cns_data(state: State<AppState>) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.clear_portfolio_data()?;
    sample_syldavia::seed_syldavia_portfolio(&db)?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn clear_workspace_dataset(state: State<AppState>) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    db.clear_portfolio_data()?;
    db.log_audit(
        &role,
        "human",
        "DATASET_CLEARED",
        "CNS_PORTFOLIO",
        "Started new blank CNS dataset",
        "",
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn export_dataset_json(
    state: State<AppState>,
    dest_path: String,
) -> Result<String, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let bundle = db.get_workspace_bundle()?;
    let json = serde_json::to_string_pretty(&bundle).map_err(|e| e.to_string())?;
    let hash = orchestrator::compute_sha256_str(&json);
    std::fs::write(&dest_path, &json).map_err(|e| e.to_string())?;
    db.log_audit(
        "Data Export",
        "human",
        "DATASET_EXPORTED_JSON",
        "CNS_PORTFOLIO",
        &format!("Exported dataset JSON ({} assets, {} locations) to {}", bundle.assets.len(), bundle.locations.len(), dest_path),
        &hash,
    )?;
    Ok(dest_path)
}

#[tauri::command]
pub fn import_dataset_json(
    state: State<AppState>,
    source_path: String,
) -> Result<WorkspaceBundle, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    let raw = std::fs::read_to_string(&source_path)
        .map_err(|e| format!("Failed to read JSON dataset '{}': {}", source_path, e))?;
    let bundle: WorkspaceBundle = serde_json::from_str(&raw)
        .map_err(|e| format!("Invalid CNS dataset JSON: {}", e))?;
    let hash = orchestrator::compute_sha256_str(&raw);
    db.import_bundle_data(&bundle)?;
    db.log_audit(
        &role,
        "human",
        "DATASET_IMPORTED_JSON",
        "CNS_PORTFOLIO",
        &format!("Imported JSON dataset ({} assets, {} locations) from {}", bundle.assets.len(), bundle.locations.len(), source_path),
        &hash,
    )?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn list_portfolios(state: State<AppState>) -> Result<PortfolioRegistry, String> {
    load_or_init_registry(&state.data_dir)
}

#[tauri::command]
pub fn switch_portfolio(
    state: State<AppState>,
    portfolio_id: String,
) -> Result<WorkspaceBundle, String> {
    let mut reg = load_or_init_registry(&state.data_dir)?;
    let target = reg
        .portfolios
        .iter()
        .find(|p| p.id == portfolio_id)
        .cloned()
        .ok_or_else(|| "Portfolio not found".to_string())?;
    let mut db = state.db.lock().map_err(|e| e.to_string())?;
    let next_db = Database::new(&state.data_dir.join(&target.db_file))?;
    copy_user_settings(&db, &next_db);
    *db = next_db;
    reg.active_portfolio_id = portfolio_id;
    save_registry(&state.data_dir, &reg)?;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn create_blank_portfolio(
    state: State<AppState>,
    payload: BlankPortfolioWizardPayload,
) -> Result<WorkspaceBundle, String> {
    if payload.name.trim().is_empty() {
        return Err("Portfolio name is required.".to_string());
    }
    let mut reg = load_or_init_registry(&state.data_dir)?;
    let id = Uuid::new_v4().to_string();
    let db_file = format!("portfolios/{}/cns_assurance.sqlite", id);
    let mut db = state.db.lock().map_err(|e| e.to_string())?;
    let role = require_write_role(&db)?;
    let next_db = Database::new(&state.data_dir.join(&db_file))?;
    copy_user_settings(&db, &next_db);

    next_db.save_omp_policy(&OmpPolicy {
        cadence_months: payload.omp_cadence_months.max(1),
        scope: if payload.omp_scope.trim().is_empty() {
            format!("{} CNS Infrastructure", payload.organisation.trim())
        } else {
            payload.omp_scope.trim().to_string()
        },
        owner: if payload.omp_owner.trim().is_empty() {
            "Obsolescence Manager".to_string()
        } else {
            payload.omp_owner.trim().to_string()
        },
        last_reviewed: Utc::now().format("%Y-%m-%d").to_string(),
    })?;

    if !payload.domains.is_empty() {
        next_db
            .conn
            .execute("DELETE FROM cns_domains", [])
            .map_err(|e| e.to_string())?;
        for dom in &payload.domains {
            next_db.upsert_cns_domain(dom)?;
        }
    }
    if let Some(loc) = &payload.first_location {
        next_db.upsert_cns_location(loc)?;
    }
    if let Some(eq) = &payload.first_equipment_type {
        next_db.upsert_equipment_type(eq)?;
    }
    if let Some(asset) = &payload.first_asset {
        next_db.upsert_asset(asset)?;
    }

    next_db.log_audit(
        &role,
        "human",
        "PORTFOLIO_CREATED",
        &id,
        &format!("Created blank portfolio '{}' ({})", payload.name.trim(), payload.organisation.trim()),
        "",
    )?;

    reg.portfolios.push(PortfolioInfo {
        id: id.clone(),
        name: payload.name.trim().to_string(),
        organisation: payload.organisation.trim().to_string(),
        description: payload.description.trim().to_string(),
        db_file,
        created_at: Utc::now().to_rfc3339(),
    });
    reg.active_portfolio_id = id;
    save_registry(&state.data_dir, &reg)?;
    *db = next_db;
    db.get_workspace_bundle()
}

#[tauri::command]
pub fn delete_portfolio(
    state: State<AppState>,
    portfolio_id: String,
) -> Result<WorkspaceBundle, String> {
    let mut reg = load_or_init_registry(&state.data_dir)?;
    if reg.portfolios.len() <= 1 {
        return Err("Cannot delete the last remaining portfolio.".to_string());
    }
    let idx = reg
        .portfolios
        .iter()
        .position(|p| p.id == portfolio_id)
        .ok_or_else(|| "Portfolio not found".to_string())?;
    let removed = reg.portfolios.remove(idx);

    let mut db = state.db.lock().map_err(|e| e.to_string())?;
    if reg.active_portfolio_id == portfolio_id {
        let fallback = reg.portfolios[0].clone();
        let next_db = Database::new(&state.data_dir.join(&fallback.db_file))?;
        copy_user_settings(&db, &next_db);
        *db = next_db;
        reg.active_portfolio_id = fallback.id;
    }
    save_registry(&state.data_dir, &reg)?;

    if removed.id != "default" {
        let folder = state.data_dir.join("portfolios").join(&removed.id);
        let _ = std::fs::remove_dir_all(folder);
    }
    db.get_workspace_bundle()
}
