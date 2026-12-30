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
    #[serde(default)]
    reset: Vec<RegistryChange>,
}

impl RegistryTweak {
    fn resolved_reset(&self) -> Vec<RegistryChange> {
        if !self.reset.is_empty() {
            return self.reset.clone();
        }
        self.apply
            .iter()
            .map(|change| RegistryChange {
                hive: change.hive,
                key: change.key.clone(),
                name: change.name.clone(),
                value: None,
                delete: true,
                existing: false,
            })
            .collect()
    }
}

#[derive(Debug, Clone, Copy, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
enum Hive {
    Hkcu,
    Hklm,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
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

#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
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
    let changes = tweak.resolved_reset();
    execute_changes(&changes, &operation, write_change)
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
    use std::collections::HashSet;

    use super::*;

    #[test]
    fn catalog_entries_are_valid_and_have_unique_ids() {
        let catalog = catalog();
        assert!(!catalog.tweaks.is_empty());

        let mut seen = HashSet::new();
        for tweak in &catalog.tweaks {
            assert!(seen.insert(tweak.id.as_str()), "duplicate id {}", tweak.id);
            assert!(!tweak.label.is_empty(), "{} needs a label", tweak.id);
            assert!(!tweak.apply.is_empty(), "{} needs apply changes", tweak.id);

            let reset = tweak.resolved_reset();
            assert!(!reset.is_empty(), "{} needs reset changes", tweak.id);

            for change in tweak.apply.iter().chain(reset.iter()) {
                assert!(!change.key.is_empty(), "{} has an empty key", tweak.id);
                assert!(!change.name.is_empty(), "{} has an empty value name", tweak.id);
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
    fn omitted_reset_defaults_to_deleting_applied_values() {
        let catalog = catalog();
        let edge_ai = catalog
            .tweaks
            .iter()
            .find(|tweak| tweak.id == "disable_edge_ai")
            .expect("disable_edge_ai");
        let reset = edge_ai.resolved_reset();
        assert_eq!(reset.len(), edge_ai.apply.len());
        assert!(reset.iter().all(|change| change.delete && change.value.is_none()));

        let mouse = catalog
            .tweaks
            .iter()
            .find(|tweak| tweak.id == "disable_mouse_acceleration")
            .expect("disable_mouse_acceleration");
        assert!(mouse.resolved_reset().iter().all(|change| !change.delete && change.value.is_some()));
    }

    #[test]
    fn unknown_tweaks_are_rejected_before_any_write() {
        assert!(apply_registry_tweak("not-a-tweak").unwrap_err().contains("対象外"));
        assert!(reset_registry_tweak("not-a-tweak").unwrap_err().contains("対象外"));
    }

    #[test]
    fn execution_stops_at_the_first_failure_and_names_the_value() {
        let catalog = catalog();
        let tweak = catalog
            .tweaks
            .iter()
            .find(|tweak| tweak.id == "disable_edge_startup")
            .expect("disable_edge_startup");
        let mut written = Vec::new();
        let error = execute_changes(&tweak.apply, "テスト操作", |change, _| {
            written.push(change.name.clone());
            Err("書き込み失敗".to_string())
        })
        .unwrap_err();

        assert_eq!(written, vec!["StartupBoostEnabled"]);
        assert!(error.contains("StartupBoostEnabled"));
        assert!(error.contains("書き込み失敗"));
    }
}
