use serde_json::json;

pub async fn chat_completion(
    base_url: &str,
    model: &str,
    system_prompt: &str,
    user_prompt: &str,
) -> Result<String, String> {
    let trimmed = base_url.trim_end_matches('/');
    let url = format!("{}/v1/chat/completions", trimmed);

    let body = json!({
        "model": model,
        "messages": [
            { "role": "system", "content": system_prompt },
            { "role": "user", "content": user_prompt }
        ],
        "temperature": 0.2,
        "max_tokens": 4096
    });

    let client = reqwest::Client::new();
    let resp = client
        .post(&url)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("LM Studio request failed: {}", e))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let text = resp.text().await.unwrap_or_default();
        return Err(format!("LM Studio error ({}): {}", status, text));
    }

    let val: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    let text = val["choices"][0]["message"]["content"]
        .as_str()
        .ok_or_else(|| "LM Studio returned no message content.".to_string())?
        .to_string();

    Ok(text)
}
