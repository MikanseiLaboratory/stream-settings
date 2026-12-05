use std::env;
use std::fs;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Command, Output};

use serde::Deserialize;

const CREATE_NO_WINDOW: u32 = 0x0800_0000;
const OPERATION: &str = "アプリのインストールに失敗しました";
const RELEASE_API_ROOT: &str = "https://api.github.com/repos";
/// winget にパッケージが無いアプリは、GitHub の最新リリースからインストーラーを取得する。
const DOWNLOAD_ATTEMPTS: &str = "3";

pub struct GitHubApp {
    pub id: &'static str,
    pub repository: &'static str,
    pub display_name: &'static str,
}

pub const GITHUB_APPS: &[GitHubApp] = &[
    GitHubApp {
        id: "omt-community-tools",
        repository: "MikanseiLaboratory/omt-community-tools",
        display_name: "OMT Community Tools",
    },
    GitHubApp {
        id: "vmix-utility",
        repository: "MikanseiLaboratory/vmix-utility",
        display_name: "vMix Utility",
    },
];

#[derive(Debug, Deserialize)]
pub struct Release {
    pub tag_name: String,
    pub assets: Vec<ReleaseAsset>,
}

#[derive(Debug, Deserialize)]
pub struct ReleaseAsset {
    pub name: String,
    pub browser_download_url: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InstallerKind {
    Msi,
    NsisExe,
}

pub fn find_app(id: &str) -> Option<&'static GitHubApp> {
    GITHUB_APPS.iter().find(|app| app.id == id)
}

pub fn release_api_url(repository: &str) -> String {
    format!("{RELEASE_API_ROOT}/{repository}/releases/latest")
}

/// Windows 向けインストーラーを選ぶ。MSI を優先し、無ければ NSIS の setup.exe を使う。
pub fn select_windows_installer(assets: &[ReleaseAsset]) -> Option<&ReleaseAsset> {
    let msi = assets
        .iter()
        .find(|asset| asset.name.to_ascii_lowercase().ends_with("_x64_en-us.msi"));
    if msi.is_some() {
        return msi;
    }
    let any_msi = assets
        .iter()
        .find(|asset| asset.name.to_ascii_lowercase().ends_with(".msi"));
    if any_msi.is_some() {
        return any_msi;
    }
    assets
        .iter()
        .find(|asset| asset.name.to_ascii_lowercase().ends_with("x64-setup.exe"))
}

pub fn installer_kind(name: &str) -> Option<InstallerKind> {
    let lower = name.to_ascii_lowercase();
    if lower.ends_with(".msi") {
        Some(InstallerKind::Msi)
    } else if lower.ends_with(".exe") {
        Some(InstallerKind::NsisExe)
    } else {
        None
    }
}

/// MSI の終了コード。3010 は再起動要求、1641 は再起動開始済みで、いずれもインストール自体は成功。
pub fn msi_exit_is_success(code: i32) -> bool {
    matches!(code, 0 | 3010 | 1641)
}

pub fn exit_message(kind: InstallerKind, code: i32) -> String {
    match (kind, code) {
        (InstallerKind::Msi, 1603) => {
            "インストーラーが失敗しました (1603)。管理者として実行しているか確認してください。".to_string()
        }
        (InstallerKind::Msi, 1618) => {
            "別のインストールが進行中です。時間をおいて再実行してください。".to_string()
        }
        (InstallerKind::Msi, 1638) => {
            "別のバージョンが既にインストールされています。".to_string()
        }
        (InstallerKind::Msi, 1925) => {
            "管理者権限が不足しています。管理者として実行してください。".to_string()
        }
        _ => format!("インストーラーが終了コード {code} で失敗しました。"),
    }
}

pub fn install_github_app(id: &str) -> Result<(), String> {
    let app = find_app(id).ok_or_else(|| format!("{OPERATION}: 対象外のアプリです。"))?;

    if !super::is_elevated() {
        return Err(format!(
            "{OPERATION}: 管理者として実行してください。"
        ));
    }

    let work = work_dir(app.id);
    fs::create_dir_all(&work).map_err(|error| format!("{OPERATION}: {error}"))?;

    let result = (|| {
        let release_path = work.join("release.json");
        download(&release_api_url(app.repository), &release_path)?;

        let json = fs::read_to_string(&release_path)
            .map_err(|error| format!("{OPERATION}: {error}"))?;
        let release: Release = serde_json::from_str(&json)
            .map_err(|error| format!("{OPERATION}: リリース情報を読めませんでした ({error})"))?;

        let asset = select_windows_installer(&release.assets).ok_or_else(|| {
            format!(
                "{OPERATION}: {} のWindows向けインストーラーが見つかりません ({})。",
                app.display_name, release.tag_name
            )
        })?;
        let kind = installer_kind(&asset.name).ok_or_else(|| {
            format!("{OPERATION}: 対応していないインストーラー形式です ({})。", asset.name)
        })?;

        let installer = work.join(installer_file_name(&asset.name)?);
        download(&asset.browser_download_url, &installer)?;
        run_installer(&installer, kind)
    })();

    let _ = fs::remove_dir_all(&work);
    result
}

fn work_dir(id: &str) -> PathBuf {
    env::temp_dir().join(format!("stream-settings-install-{id}"))
}

fn installer_file_name(name: &str) -> Result<String, String> {
    Path::new(name)
        .file_name()
        .and_then(|file_name| file_name.to_str())
        .filter(|file_name| !file_name.is_empty())
        .map(str::to_string)
        .ok_or_else(|| format!("{OPERATION}: インストーラーのファイル名が不正です ({name})。"))
}

fn curl_path() -> PathBuf {
    if let Some(root) = env::var_os("SystemRoot") {
        let candidate = PathBuf::from(root).join(r"System32\curl.exe");
        if candidate.is_file() {
            return candidate;
        }
    }
    PathBuf::from("curl.exe")
}

fn download(url: &str, target: &Path) -> Result<(), String> {
    let output = Command::new(curl_path())
        .args([
            "--fail",
            "--location",
            "--silent",
            "--show-error",
            "--retry",
            DOWNLOAD_ATTEMPTS,
            "--output",
        ])
        .arg(target)
        .arg(url)
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|error| format!("{OPERATION}: {error}"))?;

    if output.status.success() {
        return Ok(());
    }

    Err(format!(
        "{OPERATION}: ダウンロードに失敗しました。{}",
        output_detail(&output)
    ))
}

fn run_installer(installer: &Path, kind: InstallerKind) -> Result<(), String> {
    let mut command = match kind {
        InstallerKind::Msi => {
            let mut command = Command::new("msiexec.exe");
            command
                .arg("/i")
                .arg(installer)
                .args(["/qn", "/norestart"]);
            command
        }
        InstallerKind::NsisExe => {
            let mut command = Command::new(installer);
            command.arg("/S");
            command
        }
    };

    let output = command
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|error| format!("{OPERATION}: {error}"))?;

    let code = output.status.code().unwrap_or(-1);
    let success = match kind {
        InstallerKind::Msi => msi_exit_is_success(code),
        InstallerKind::NsisExe => code == 0,
    };
    if success {
        return Ok(());
    }

    Err(format!(
        "{OPERATION}: {} {}",
        exit_message(kind, code),
        output_detail(&output)
    ))
}

fn output_detail(output: &Output) -> String {
    let stderr = String::from_utf8_lossy(&output.stderr);
    let stdout = String::from_utf8_lossy(&output.stdout);
    let text = if stderr.trim().is_empty() {
        stdout.trim()
    } else {
        stderr.trim()
    };
    if text.is_empty() {
        return String::new();
    }
    text.lines()
        .rev()
        .take(6)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect::<Vec<_>>()
        .join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn asset(name: &str) -> ReleaseAsset {
        ReleaseAsset {
            name: name.to_string(),
            browser_download_url: format!("https://example.com/{name}"),
        }
    }

    #[test]
    fn known_apps_are_looked_up_by_id() {
        assert_eq!(
            find_app("omt-community-tools").map(|app| app.repository),
            Some("MikanseiLaboratory/omt-community-tools")
        );
        assert_eq!(
            find_app("vmix-utility").map(|app| app.repository),
            Some("MikanseiLaboratory/vmix-utility")
        );
        assert!(find_app("unknown-app").is_none());
    }

    #[test]
    fn release_api_url_points_at_latest_release() {
        assert_eq!(
            release_api_url("MikanseiLaboratory/omt-community-tools"),
            "https://api.github.com/repos/MikanseiLaboratory/omt-community-tools/releases/latest"
        );
    }

    #[test]
    fn msi_is_preferred_over_setup_exe() {
        let assets = [
            asset("OMT.Tools_0.2.3_x64-setup.exe"),
            asset("OMT.Tools_0.2.3_x64_en-US.msi"),
            asset("OMT.Tools_0.2.3_x64_en-US.msi.sig"),
        ];
        assert_eq!(
            select_windows_installer(&assets).map(|asset| asset.name.as_str()),
            Some("OMT.Tools_0.2.3_x64_en-US.msi")
        );
    }

    #[test]
    fn setup_exe_is_used_when_no_msi_exists() {
        let assets = [
            asset("vmix-utility_3.0.0_x64-setup.exe"),
            asset("vmix-utility_3.0.0_macos.zip"),
        ];
        assert_eq!(
            select_windows_installer(&assets).map(|asset| asset.name.as_str()),
            Some("vmix-utility_3.0.0_x64-setup.exe")
        );
    }

    #[test]
    fn missing_windows_installer_is_reported() {
        let assets = [asset("app_1.0.0_amd64.deb"), asset("app_1.0.0_aarch64.dmg")];
        assert!(select_windows_installer(&assets).is_none());
    }

    #[test]
    fn installer_kind_matches_extension() {
        assert_eq!(installer_kind("app_1.0.0_x64_en-US.msi"), Some(InstallerKind::Msi));
        assert_eq!(installer_kind("app_1.0.0_x64-setup.exe"), Some(InstallerKind::NsisExe));
        assert_eq!(installer_kind("app_1.0.0_amd64.deb"), None);
    }

    #[test]
    fn msi_reboot_codes_count_as_success() {
        assert!(msi_exit_is_success(0));
        assert!(msi_exit_is_success(3010));
        assert!(msi_exit_is_success(1641));
        assert!(!msi_exit_is_success(1603));
        assert!(!msi_exit_is_success(1618));
    }

    #[test]
    fn msi_exit_codes_are_explained() {
        assert!(exit_message(InstallerKind::Msi, 1618).contains("別のインストール"));
        assert!(exit_message(InstallerKind::Msi, 1638).contains("既にインストール"));
        assert!(exit_message(InstallerKind::NsisExe, 2).contains("2"));
    }

    #[test]
    fn installer_file_name_keeps_only_the_file_name() {
        assert_eq!(
            installer_file_name("OMT.Tools_0.2.3_x64_en-US.msi").unwrap(),
            "OMT.Tools_0.2.3_x64_en-US.msi"
        );
        assert_eq!(installer_file_name(r"..\evil.exe").unwrap(), "evil.exe");
        assert!(installer_file_name("").is_err());
    }
}
