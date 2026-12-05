use windows::Win32::UI::WindowsAndMessaging::{
    IDNO, IDYES, MB_DEFBUTTON1, MB_ICONQUESTION, MB_SETFOREGROUND, MB_TOPMOST, MB_YESNO,
    MessageBoxW,
};
use windows::core::PCWSTR;

const OPERATION: &str = "更新の確認ダイアログを表示できませんでした";
const TITLE: &str = "Stream Settings の更新";
/// ダイアログに載せる更新内容の上限。長すぎる本文は MessageBox 側で切れるため、こちらで丸める。
const NOTES_LIMIT: usize = 400;

/// 更新の確認メッセージを組み立てる。ダイアログの表示そのものは環境依存なので、
/// 文言だけを純粋な関数として切り出してテストできるようにしている。
pub fn update_prompt(version: &str, notes: Option<&str>) -> String {
    let mut message = format!(
        "新しいバージョン {version} が利用可能です。\n\n\
         いま更新をダウンロードしてインストールし、アプリを再起動しますか？\n\n\
         「いいえ」を選ぶと、次回の起動時に改めて確認します。"
    );

    if let Some(notes) = notes.map(str::trim).filter(|notes| !notes.is_empty()) {
        message.push_str("\n\n--- 更新内容 ---\n");
        message.push_str(&truncate(notes, NOTES_LIMIT));
    }

    message
}

fn truncate(text: &str, limit: usize) -> String {
    if text.chars().count() <= limit {
        return text.to_string();
    }
    let mut truncated = text.chars().take(limit).collect::<String>();
    truncated.push('…');
    truncated
}

fn to_wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(std::iter::once(0)).collect()
}

/// 更新をインストールしてよいかを確認するモーダルダイアログを表示する。
/// 「はい」で true、「いいえ」で false を返す。
pub fn confirm_update(version: &str, notes: Option<&str>) -> Result<bool, String> {
    let message = to_wide(&update_prompt(version, notes));
    let title = to_wide(TITLE);

    let result = unsafe {
        MessageBoxW(
            None,
            PCWSTR(message.as_ptr()),
            PCWSTR(title.as_ptr()),
            MB_YESNO | MB_ICONQUESTION | MB_SETFOREGROUND | MB_TOPMOST | MB_DEFBUTTON1,
        )
    };

    if result == IDYES {
        return Ok(true);
    }
    if result == IDNO {
        return Ok(false);
    }

    Err(format!("{OPERATION}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prompt_mentions_new_version() {
        let prompt = update_prompt("0.1.8", None);
        assert!(prompt.contains("0.1.8"));
        assert!(prompt.contains("再起動"));
        assert!(!prompt.contains("更新内容"));
    }

    #[test]
    fn prompt_includes_trimmed_notes() {
        let prompt = update_prompt("0.1.8", Some("  不具合の修正  \n"));
        assert!(prompt.contains("--- 更新内容 ---"));
        assert!(prompt.contains("不具合の修正"));
    }

    #[test]
    fn prompt_ignores_blank_notes() {
        for notes in [None, Some(""), Some("   \n\t ")] {
            assert!(!update_prompt("0.1.8", notes).contains("更新内容"));
        }
    }

    #[test]
    fn prompt_truncates_long_notes() {
        let notes = "あ".repeat(NOTES_LIMIT + 50);
        let prompt = update_prompt("0.1.8", Some(&notes));
        assert!(prompt.ends_with('…'));
        assert_eq!(
            prompt.matches('あ').count(),
            NOTES_LIMIT,
            "更新内容は上限までに丸める"
        );
    }

    #[test]
    fn wide_string_is_nul_terminated() {
        let wide = to_wide("更新");
        assert_eq!(wide.last(), Some(&0));
        assert!(wide.len() > 1);
    }
}
