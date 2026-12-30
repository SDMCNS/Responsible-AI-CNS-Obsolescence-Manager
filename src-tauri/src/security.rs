use keyring::Entry;
use std::path::PathBuf;

const SERVICE_NAME: &str = "ai.responsible.cnsassurance";
const KEY_USER: &str = "gemini_api_key";

pub fn get_gemini_api_key() -> Option<String> {
    if let Ok(entry) = Entry::new(SERVICE_NAME, KEY_USER) {
        if let Ok(secret) = entry.get_password() {
            let trimmed = secret.trim().to_string();
            if !trimmed.is_empty() {
                return Some(trimmed);
            }
        }
    }

    let candidates = [
        PathBuf::from("api key"),
        PathBuf::from("../api key"),
        PathBuf::from("../Editor/api key"),
    ];
    for path in candidates {
        if let Ok(content) = std::fs::read_to_string(&path) {
            let trimmed = content.trim().to_string();
            if !trimmed.is_empty() {
                return Some(trimmed);
            }
        }
    }
    None
}

pub fn set_gemini_api_key(api_key: &str) -> Result<(), String> {
    let entry = Entry::new(SERVICE_NAME, KEY_USER).map_err(|e| e.to_string())?;
    let trimmed = api_key.trim();
    if trimmed.is_empty() {
        let _ = entry.delete_credential();
        Ok(())
    } else {
        entry.set_password(trimmed).map_err(|e| e.to_string())
    }
}
