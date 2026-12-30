use crate::models::BackupInfo;
use chrono::Utc;
use rusqlite::{backup::Backup, Connection};
use std::path::Path;
use std::time::Duration;

pub fn create_verified_backup(db_path: &Path, backup_dir: &Path) -> Result<BackupInfo, String> {
    std::fs::create_dir_all(backup_dir).map_err(|e| e.to_string())?;
    let now = Utc::now();
    let filename = format!(
        "cns_assurance_backup_{}.sqlite",
        now.format("%Y%m%d_%H%M%S")
    );
    let dest_path = backup_dir.join(&filename);

    let src = Connection::open(db_path).map_err(|e| e.to_string())?;
    let mut dst = Connection::open(&dest_path).map_err(|e| e.to_string())?;
    {
        let backup = Backup::new(&src, &mut dst).map_err(|e| e.to_string())?;
        backup
            .run_to_completion(10, Duration::from_millis(50), None)
            .map_err(|e| e.to_string())?;
    }

    let integrity: String = dst
        .query_row("PRAGMA integrity_check;", [], |row| row.get(0))
        .map_err(|e| e.to_string())?;
    if integrity.to_lowercase() != "ok" {
        return Err(format!("Backup integrity check failed: {}", integrity));
    }

    let size_bytes = std::fs::metadata(&dest_path).map(|m| m.len()).unwrap_or(0);
    Ok(BackupInfo {
        filename,
        path: dest_path.to_string_lossy().to_string(),
        size_bytes,
        created_at: now.to_rfc3339(),
    })
}

pub fn list_backups(backup_dir: &Path) -> Result<Vec<BackupInfo>, String> {
    if !backup_dir.exists() {
        return Ok(vec![]);
    }
    let mut out = vec![];
    for entry in std::fs::read_dir(backup_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) == Some("sqlite") {
            let meta = entry.metadata().map_err(|e| e.to_string())?;
            let filename = entry.file_name().to_string_lossy().to_string();
            let modified = meta
                .modified()
                .ok()
                .and_then(|t| {
                    let dt: chrono::DateTime<Utc> = t.into();
                    Some(dt.to_rfc3339())
                })
                .unwrap_or_default();
            out.push(BackupInfo {
                filename,
                path: path.to_string_lossy().to_string(),
                size_bytes: meta.len(),
                created_at: modified,
            });
        }
    }
    out.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    Ok(out)
}
