//! The desktop shell's own text (the macOS menu and the launcher page), in
//! the operating system's language. It is the `desktop.*` messages of
//! `locales/<code>.json`, the files the app itself uses (`src/lib/i18n`),
//! built into the binary. A language picked in Settings only changes the
//! app's pages: the shell starts before there is a page to ask.

use std::collections::HashMap;

use serde::Serialize;

/// English first: it fills in for messages another language doesn't have.
/// A new language needs a line here and one in src/lib/i18n/catalogs.ts.
const CATALOGS: &[(&str, &str)] = &[
    ("en", include_str!("../../../locales/en.json")),
    ("fr", include_str!("../../../locales/fr.json")),
    ("zh-CN", include_str!("../../../locales/zh-CN.json")),
];

const PREFIX: &str = "desktop.";

/// The languages the user prefers, best first: System Settings on macOS, the
/// display languages on Windows, LANGUAGE, LC_ALL, LC_MESSAGES or LANG on Linux.
pub fn system_locales() -> Vec<String> {
    sys_locale::get_locales().collect()
}

/// The desktop messages of one language, without their "desktop." prefix.
#[derive(Clone, Serialize)]
pub struct Text {
    locale: String,
    strings: HashMap<String, String>,
}

impl Text {
    pub fn for_locales(wanted: &[String]) -> Self {
        let available: Vec<&str> = CATALOGS.iter().map(|(code, _)| *code).collect();
        let locale = pick(wanted, &available);
        let mut strings = messages(CATALOGS[0].1);
        if let Some((_, json)) = CATALOGS[1..].iter().find(|(code, _)| *code == locale) {
            strings.extend(messages(json));
        }
        Text { locale: locale.to_string(), strings }
    }

    /// A message; its key if there is none, so a mistake shows.
    pub fn get(&self, key: &str) -> String {
        self.strings.get(key).cloned().unwrap_or_else(|| key.to_string())
    }
}

fn messages(json: &str) -> HashMap<String, String> {
    let all: HashMap<String, serde_json::Value> = serde_json::from_str(json).unwrap_or_default();
    all.into_iter()
        .filter_map(|(key, value)| {
            Some((key.strip_prefix(PREFIX)?.to_string(), value.as_str()?.to_string()))
        })
        .collect()
}

/// (language, is it Traditional Chinese) of "zh-Hant-TW", "de_DE.UTF-8", ...
fn language(tag: &str) -> (String, bool) {
    let tag = tag.split(['.', '@']).next().unwrap_or_default().to_lowercase().replace('_', "-");
    let mut parts = tag.split('-');
    let language = parts.next().unwrap_or_default().to_string();
    let rest: Vec<&str> = parts.collect();
    let traditional = language == "zh"
        && !rest.contains(&"hans")
        && rest.iter().any(|p| ["hant", "tw", "hk", "mo"].contains(p));
    (language, traditional)
}

/// The same choice resolveLocale() makes in src/lib/i18n/locale.ts.
fn pick<'a>(wanted: &[String], available: &[&'a str]) -> &'a str {
    for tag in wanted {
        let exact = available.iter().find(|a| a.eq_ignore_ascii_case(tag));
        if let Some(found) = exact.or_else(|| available.iter().find(|a| language(a) == language(tag))) {
            return found;
        }
    }
    available[0]
}

#[cfg(test)]
mod tests {
    use super::*;

    fn picked(wanted: &[&str]) -> &'static str {
        let wanted: Vec<String> = wanted.iter().map(|s| s.to_string()).collect();
        pick(&wanted, &["en", "de", "pt-BR", "zh-CN"])
    }

    #[test]
    fn picks_the_first_language_the_app_has() {
        assert_eq!(picked(&["pt-br"]), "pt-BR");
        assert_eq!(picked(&["de_AT.UTF-8"]), "de");
        assert_eq!(picked(&["fr-FR", "de-DE"]), "de");
        assert_eq!(picked(&["fr-FR", "en-US", "de-DE"]), "en");
        assert_eq!(picked(&["zh-Hans-HK"]), "zh-CN");
        assert_eq!(picked(&["zh-TW"]), "en");
        assert_eq!(picked(&["", "C"]), "en");
    }

    #[test]
    fn french_systems_get_french() {
        let text = Text::for_locales(&["fr-CA".to_string()]);
        assert_eq!(text.locale, "fr");
        assert_eq!(text.get("menu.quit"), "Quitter {app}");
    }

    #[test]
    fn simplified_chinese_systems_get_chinese() {
        let text = Text::for_locales(&["zh-Hans-CN".to_string()]);
        assert_eq!(text.locale, "zh-CN");
        assert_eq!(text.get("menu.quit"), "退出 {app}");
        assert_eq!(Text::for_locales(&["zh-Hant-TW".to_string()]).locale, "en");
    }

    #[test]
    fn every_message_the_shell_uses_exists() {
        let text = Text::for_locales(&[]);
        let sources = [include_str!("main.rs"), include_str!("../../launcher/index.html")];
        let mut used = 0;
        for source in sources {
            for call in source.split("t(\"").skip(1) {
                let key = call.split('"').next().unwrap();
                if !key.chars().all(|c| c.is_ascii_alphanumeric() || c == '.') {
                    continue;
                }
                assert!(text.strings.contains_key(key), "no message desktop.{key}");
                used += 1;
            }
        }
        assert!(used > 25, "found only {used} messages in use");
        for key in ["wasStopped", "wasStoppedOutput", "exited", "exitedOutput"] {
            assert!(text.strings.contains_key(key));
        }
    }
}
