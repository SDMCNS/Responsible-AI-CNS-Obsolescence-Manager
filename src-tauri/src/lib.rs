pub mod backup;
pub mod commands;
pub mod db;
pub mod gemini;
pub mod lm_studio;
pub mod models;
pub mod orchestrator;
pub mod sample_syldavia;
pub mod security;

use commands::AppState;
use db::Database;
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::path::PathBuf::from("."));
            let reg = commands::load_or_init_registry(&data_dir)
                .expect("Failed to load portfolio registry");
            let active_rel = reg
                .portfolios
                .iter()
                .find(|p| p.id == reg.active_portfolio_id)
                .map(|p| p.db_file.clone())
                .unwrap_or_else(|| "cns_assurance.sqlite".to_string());
            let db_path = data_dir.join(active_rel);
            let db = Database::new(&db_path).expect("Failed to initialize SQLite database");
            app.manage(AppState {
                db: Mutex::new(db),
                data_dir,
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_workspace_bundle,
            commands::attach_original_file,
            commands::upsert_cns_domain,
            commands::delete_cns_domain,
            commands::upsert_cns_location,
            commands::delete_cns_location,
            commands::upsert_equipment_type,
            commands::delete_equipment_type,
            commands::upsert_asset,
            commands::delete_asset,
            commands::resolve_orphan_review,
            commands::upsert_dependency,
            commands::upsert_evidence,
            commands::upsert_claim,
            commands::upsert_assessment,
            commands::create_new_assessment_version,
            commands::upsert_consideration,
            commands::upsert_resolution_option,
            commands::save_scoring_config,
            commands::upsert_decision,
            commands::sign_decision,
            commands::upsert_action,
            commands::approve_decision_funding,
            commands::complete_triggered_review,
            commands::trigger_manual_review,
            commands::save_omp_policy,
            commands::upsert_methodology,
            commands::upsert_reg_source,
            commands::queue_reg_update,
            commands::resolve_reg_update,
            commands::upsert_reg_applicability,
            commands::upsert_meeting_minute,
            commands::search_meeting_minutes_bm25,
            commands::run_cns_ai_challenge,
            commands::update_ai_disposition,
            commands::delete_ai_observation,
            commands::clear_ai_observations,
            commands::export_report_file,
            commands::get_settings,
            commands::save_settings,
            commands::create_backup,
            commands::list_backups,
            commands::load_sample_cns_data,
            commands::clear_workspace_dataset,
            commands::export_dataset_json,
            commands::import_dataset_json,
            commands::list_portfolios,
            commands::switch_portfolio,
            commands::create_blank_portfolio,
            commands::delete_portfolio,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
