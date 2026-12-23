use std::{
    fs::OpenOptions,
    io::Write,
    path::{Path, PathBuf},
};

use tauri::{
    image::Image,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager,
};

const MAIN_WINDOW_LABEL: &str = "main";
const SHOW_MENU_ID: &str = "show";
const QUIT_MENU_ID: &str = "quit";

fn normalized_png_path(path: &Path) -> PathBuf {
    if path
        .extension()
        .is_some_and(|extension| extension.to_string_lossy().eq_ignore_ascii_case("png"))
    {
        path.to_path_buf()
    } else {
        path.with_extension("png")
    }
}

fn show_main_window(app: &tauri::AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW_LABEL) {
        window.show()?;
        window.unminimize()?;
        window.set_focus()?;
    }
    Ok(())
}

#[tauri::command]
fn hide_main_window(app: tauri::AppHandle) -> Result<(), String> {
    app.get_webview_window(MAIN_WINDOW_LABEL)
        .ok_or_else(|| "メインウィンドウが見つかりません".to_string())?
        .hide()
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn save_png(path: PathBuf, bytes: Vec<u8>) -> Result<String, String> {
    let path = normalized_png_path(&path);
    let mut file = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&path)
        .map_err(|error| {
            if error.kind() == std::io::ErrorKind::AlreadyExists {
                "同名のファイルが既に存在します。別の名前を指定してください".to_string()
            } else {
                format!("PNGファイルを作成できませんでした: {error}")
            }
        })?;
    file.write_all(&bytes)
        .map_err(|error| format!("PNGファイルへ書き込めませんでした: {error}"))?;
    file.sync_all()
        .map_err(|error| format!("PNGファイルを確定できませんでした: {error}"))?;
    Ok(path.to_string_lossy().into_owned())
}

fn configure_tray(app: &tauri::App) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, SHOW_MENU_ID, "Sumisashiを表示", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(
        app,
        QUIT_MENU_ID,
        "Sumisashiを終了",
        true,
        Some("CmdOrCtrl+Q"),
    )?;
    let menu = Menu::with_items(app, &[&show, &separator, &quit])?;
    let icon = Image::from_bytes(include_bytes!("../../assets/tray-dark.png"))?;

    TrayIconBuilder::with_id("sumisashi-tray")
        .icon_templated(icon)
        .tooltip("Sumisashi")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            SHOW_MENU_ID => {
                let _ = show_main_window(app);
            }
            QUIT_MENU_ID => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if matches!(
                event,
                TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                }
            ) {
                let _ = show_main_window(tray.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![hide_main_window, save_png])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            configure_tray(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.emit("sumisashi://close-requested", ());
            }
        })
        .build(tauri::generate_context!())
        .expect("Tauriアプリケーションを構築できませんでした");

    #[cfg(target_os = "macos")]
    app.run(|app, event| {
        if let tauri::RunEvent::Reopen { .. } = event {
            let _ = show_main_window(app);
        }
    });
    #[cfg(not(target_os = "macos"))]
    app.run(|_, _| {});
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn png_extension_is_added_and_preserved_case_insensitively() {
        assert_eq!(
            normalized_png_path(Path::new("drawing")),
            PathBuf::from("drawing.png")
        );
        assert_eq!(
            normalized_png_path(Path::new("drawing.PNG")),
            PathBuf::from("drawing.PNG")
        );
        assert_eq!(
            normalized_png_path(Path::new("drawing.jpg")),
            PathBuf::from("drawing.png")
        );
    }
}
