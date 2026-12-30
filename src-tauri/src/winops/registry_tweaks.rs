use serde::Deserialize;

use super::registry::{
    delete_hkcu_value, delete_hklm_value, set_existing_hklm_number, set_hkcu_dword, set_hkcu_sz,
    set_hklm_dword, set_hklm_sz,
};

const CATALOG_JSON: &str = include_str!("../../../shared/registry-tweaks.json");

#[derive(Debug, Deserialize)]
struct Catalog {
    #[allow(dead_code)]
    version: u32,
    tweaks: Vec<RegistryTweak>,
}

#[derive(Debug, Deserialize)]
struct RegistryTweak {
    id: String,
    label: String,
    apply: Vec<RegistryChange>,
    reset: Vec<RegistryChange>,
}

#[derive(Debug, Clone, Copy, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
enum Hive {
    Hkcu,
    Hklm,
}

#[derive(Debug, Deserialize, PartialEq, Eq)]
struct RegistryChange {
    hive: Hive,
    key: String,
    name: String,
    #[serde(default)]
    value: Option<RegistryValue>,
    #[serde(default)]
    delete: bool,
    #[serde(default)]
    existing: bool,
}

#[derive(Debug, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
enum RegistryValue {
    Dword(u32),
    Sz(String),
}

pub fn apply_registry_tweak(tweak_id: &str) -> Result<(), String> {
    let catalog = catalog();
    let tweak = find_tweak(&catalog, tweak_id)?;
    let operation = format!("「{}」の適用に失敗しました", tweak.label);
    execute_changes(&tweak.apply, &operation, write_change)
}

pub fn reset_registry_tweak(tweak_id: &str) -> Result<(), String> {
    let catalog = catalog();
    let tweak = find_tweak(&catalog, tweak_id)?;
    let operation = format!("「{}」を既定に戻す操作に失敗しました", tweak.label);
    execute_changes(&tweak.reset, &operation, write_change)
}

fn find_tweak<'a>(catalog: &'a Catalog, tweak_id: &str) -> Result<&'a RegistryTweak, String> {
    catalog
        .tweaks
        .iter()
        .find(|tweak| tweak.id == tweak_id)
        .ok_or_else(|| "設定の変更に失敗しました: 対象外の設定です。".to_string())
}

fn execute_changes<F>(
    changes: &[RegistryChange],
    operation: &str,
    mut write: F,
) -> Result<(), String>
where
    F: FnMut(&RegistryChange, &str) -> Result<(), String>,
{
    for change in changes {
        if let Err(error) = write(change, operation) {
            return Err(format!("{error}（対象: {}）", change.name));
        }
    }
    Ok(())
}

fn write_change(change: &RegistryChange, operation: &str) -> Result<(), String> {
    if change.delete {
        return match change.hive {
            Hive::Hkcu => delete_hkcu_value(&change.key, &change.name, operation),
            Hive::Hklm => delete_hklm_value(&change.key, &change.name, operation),
        };
    }

    match (&change.value, change.hive) {
        (Some(RegistryValue::Dword(value)), Hive::Hkcu) => {
            set_hkcu_dword(&change.key, &change.name, *value, operation)
        }
        (Some(RegistryValue::Dword(value)), Hive::Hklm) => {
            if change.existing {
                let applied =
                    set_existing_hklm_number(&change.key, &change.name, *value, operation)?;
                if !applied {
                    return Err(format!(
                        "{operation}: 対象のサービスまたは設定先が見つかりません。"
                    ));
                }
                Ok(())
            } else {
                set_hklm_dword(&change.key, &change.name, *value, operation)
            }
        }
        (Some(RegistryValue::Sz(value)), Hive::Hkcu) => {
            set_hkcu_sz(&change.key, &change.name, value, operation)
        }
        (Some(RegistryValue::Sz(value)), Hive::Hklm) => {
            set_hklm_sz(&change.key, &change.name, value, operation)
        }
        (None, _) => Err(format!("{operation}: 書き込む値がありません。")),
    }
}

fn catalog() -> Catalog {
    serde_json::from_str(CATALOG_JSON).expect("shared registry-tweaks.json")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tweak<'a>(catalog: &'a Catalog, id: &str) -> &'a RegistryTweak {
        catalog
            .tweaks
            .iter()
            .find(|tweak| tweak.id == id)
            .unwrap_or_else(|| panic!("missing tweak {id}"))
    }

    fn dword(change: &RegistryChange) -> Option<u32> {
        match change.value {
            Some(RegistryValue::Dword(value)) => Some(value),
            _ => None,
        }
    }

    #[test]
    fn catalog_has_the_nine_approved_tweaks_in_unique_order() {
        let catalog = catalog();
        let ids: Vec<&str> = catalog
            .tweaks
            .iter()
            .map(|tweak| tweak.id.as_str())
            .collect();
        assert_eq!(
            ids,
            [
                "prevent_update_auto_reboot",
                "disable_device_auto_app_download",
                "disable_background_apps",
                "disable_ai_service_autostart",
                "disable_edge_startup",
                "disable_edge_ai",
                "disable_chrome_ai",
                "disable_mouse_acceleration",
                "enable_end_task",
            ]
        );
    }

    #[test]
    fn every_change_is_a_set_or_delete_and_every_tweak_has_both_directions() {
        let catalog = catalog();
        for tweak in &catalog.tweaks {
            assert!(!tweak.label.is_empty(), "{} needs a label", tweak.id);
            assert!(!tweak.apply.is_empty(), "{} needs apply changes", tweak.id);
            assert!(!tweak.reset.is_empty(), "{} needs reset changes", tweak.id);
            for change in tweak.apply.iter().chain(tweak.reset.iter()) {
                assert!(!change.key.is_empty(), "{} has an empty key", tweak.id);
                assert!(
                    !change.name.is_empty(),
                    "{} has an empty value name",
                    tweak.id
                );
                assert_ne!(
                    change.delete,
                    change.value.is_some(),
                    "{} must be exactly one of set or delete",
                    tweak.id
                );
            }
        }
    }

    #[test]
    fn source_commit_is_pinned_in_the_shared_catalog() {
        assert!(CATALOG_JSON.contains("8015777d729d02bc698c287143033eed781c436a"));
        assert!(CATALOG_JSON.contains("MIT"));
    }

    #[test]
    fn update_reboot_and_device_download_values_match_upstream() {
        let catalog = catalog();
        let reboot = tweak(&catalog, "prevent_update_auto_reboot");
        assert_eq!(reboot.apply.len(), 2);
        assert_eq!(dword(&reboot.apply[0]), Some(1));
        assert_eq!(reboot.apply[0].name, "NoAutoRebootWithLoggedOnUsers");
        assert_eq!(dword(&reboot.apply[1]), Some(4));
        assert_eq!(reboot.apply[1].name, "AUOptions");
        assert!(reboot.reset.iter().all(|change| change.delete));

        let device = tweak(&catalog, "disable_device_auto_app_download");
        assert_eq!(device.apply.len(), 3);
        assert!(device.apply.iter().all(|change| dword(change) == Some(1)));
        assert!(
            device
                .apply
                .iter()
                .any(|change| change.name == "DisableWpbtExecution")
        );
        assert!(device.reset.iter().all(|change| change.delete));
    }

    #[test]
    fn background_and_ai_service_values_match_upstream() {
        let catalog = catalog();
        let background = tweak(&catalog, "disable_background_apps");
        assert_eq!(background.apply.len(), 2);
        assert_eq!(dword(&background.apply[0]), Some(1));
        assert_eq!(dword(&background.apply[1]), Some(0));
        assert!(background.reset.iter().all(|change| change.delete));

        let ai_service = tweak(&catalog, "disable_ai_service_autostart");
        assert_eq!(dword(&ai_service.apply[0]), Some(3));
        assert_eq!(dword(&ai_service.reset[0]), Some(2));
        assert!(ai_service.apply[0].key.ends_with(r"Services\WSAIFabricSvc"));
        assert!(ai_service.apply[0].existing);
        assert!(ai_service.reset[0].existing);
    }

    #[test]
    fn browser_tweaks_copy_the_full_upstream_sets_and_reset_by_deleting() {
        let catalog = catalog();
        let edge_startup = tweak(&catalog, "disable_edge_startup");
        assert_eq!(edge_startup.apply.len(), 2);
        assert!(
            edge_startup
                .apply
                .iter()
                .all(|change| dword(change) == Some(0))
        );

        let edge_ai = tweak(&catalog, "disable_edge_ai");
        assert_eq!(edge_ai.apply.len(), 18);
        assert_eq!(edge_ai.reset.len(), 18);
        assert_eq!(
            dword(
                edge_ai
                    .apply
                    .iter()
                    .find(|change| change.name == "GenAILocalFoundationalModelSettings")
                    .unwrap()
            ),
            Some(1)
        );
        assert!(edge_ai.reset.iter().all(|change| change.delete));

        let chrome = tweak(&catalog, "disable_chrome_ai");
        assert_eq!(chrome.apply.len(), 16);
        assert_eq!(chrome.reset.len(), 16);
        assert_eq_value(&chrome.apply, "AutofillPredictionSettings", Some(2));
        assert_eq!(dword(&chrome.apply[0]), Some(1));
        assert!(chrome.reset.iter().all(|change| change.delete));
    }

    fn assert_eq_value(changes: &[RegistryChange], name: &str, expected: Option<u32>) {
        let change = changes
            .iter()
            .find(|change| change.name == name)
            .unwrap_or_else(|| panic!("missing {name}"));
        assert_eq!(dword(change), expected);
    }

    #[test]
    fn mouse_acceleration_and_end_task_reset_to_upstream_defaults() {
        let catalog = catalog();
        let mouse = tweak(&catalog, "disable_mouse_acceleration");
        assert_eq!(mouse.apply.len(), 3);
        for change in &mouse.apply {
            assert_eq!(change.value, Some(RegistryValue::Sz("0".to_string())));
        }
        assert_eq!(
            mouse.reset[0].value,
            Some(RegistryValue::Sz("1".to_string()))
        );
        assert_eq!(
            mouse.reset[1].value,
            Some(RegistryValue::Sz("6".to_string()))
        );
        assert_eq!(
            mouse.reset[2].value,
            Some(RegistryValue::Sz("10".to_string()))
        );

        let end_task = tweak(&catalog, "enable_end_task");
        assert_eq!(dword(&end_task.apply[0]), Some(1));
        assert_eq!(dword(&end_task.reset[0]), Some(0));
        assert_eq!(end_task.apply[0].name, "TaskbarEndTask");
    }

    #[test]
    fn unknown_tweaks_are_rejected_before_any_write() {
        let catalog = catalog();
        assert!(find_tweak(&catalog, "not-a-tweak").is_err());
        assert!(
            apply_registry_tweak("not-a-tweak")
                .unwrap_err()
                .contains("対象外")
        );
        assert!(
            reset_registry_tweak("not-a-tweak")
                .unwrap_err()
                .contains("対象外")
        );
    }

    #[test]
    fn execution_stops_at_the_first_failure_and_names_the_value() {
        let catalog = catalog();
        let tweak = tweak(&catalog, "disable_edge_startup");
        let mut written = Vec::new();
        let error = execute_changes(&tweak.apply, "テスト操作", |change, _| {
            if change.name == "StartupBoostEnabled" {
                written.push(change.name.clone());
                Err("書き込み失敗".to_string())
            } else {
                written.push(change.name.clone());
                Ok(())
            }
        })
        .unwrap_err();

        assert_eq_strings(&written, &["StartupBoostEnabled"]);
        assert!(error.contains("StartupBoostEnabled"));
        assert!(error.contains("書き込み失敗"));
    }

    fn assert_eq_strings(actual: &[String], expected: &[&str]) {
        let actual: Vec<&str> = actual.iter().map(String::as_str).collect();
        assert_eq!(actual, expected);
    }
}
