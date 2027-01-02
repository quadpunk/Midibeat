#![windows_subsystem = "windows"]
mod lan;

use include_dir::{include_dir, Dir};
use tao::{event::{Event, WindowEvent}, event_loop::{ControlFlow, EventLoopBuilder}, window::{Fullscreen, WindowBuilder}};
use wry::{http::{Request, Response}, WebContext, WebViewBuilder};

// Hela spelet bäddas in i exe-filen.
static WWW: Dir = include_dir!("$CARGO_MANIFEST_DIR/../app/src/main/assets/www");

fn serve(req: Request<Vec<u8>>) -> Response<std::borrow::Cow<'static, [u8]>> {
    let path = req.uri().path().trim_start_matches('/');
    let path = if path.is_empty() { "index.html" } else { path };
    let Some(file) = WWW.get_file(path) else {
        return Response::builder().status(404).body(Vec::new().into()).unwrap();
    };
    let mime = match path.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript; charset=utf-8",
        "css" => "text/css",
        "json" | "webmanifest" => "application/json",
        "mp3" => "audio/mpeg",
        "png" => "image/png",
        "svg" => "image/svg+xml",
        "woff2" => "font/woff2",
        _ => "application/octet-stream",
    };
    Response::builder().header("Content-Type", mime).body(file.contents().into()).unwrap()
}

// Samma ikon som Android-appen (resurs 1 i exe-filen).
fn window_icon() -> Option<tao::window::Icon> {
    #[cfg(windows)]
    {
        use tao::platform::windows::IconExtWindows;
        return tao::window::Icon::from_resource(1, None).ok();
    }
    #[allow(unreachable_code)]
    None
}

// Windows räknar inte MIDI-pads och handkontroller som aktivitet och släckte skärmen mitt i en låt.
// Gäller tråden som anropar, tills den säger något annat eller programmet stängs.
fn keep_awake(on: bool) {
    #[cfg(windows)]
    {
        #[link(name = "kernel32")]
        extern "system" {
            fn SetThreadExecutionState(flags: u32) -> u32;
        }
        const CONTINUOUS: u32 = 0x8000_0000;
        const SYSTEM_AND_DISPLAY: u32 = 0x1 | 0x2;
        unsafe { SetThreadExecutionState(if on { CONTINUOUS | SYSTEM_AND_DISPLAY } else { CONTINUOUS }) };
    }
    #[cfg(not(windows))]
    let _ = on;
}

enum Ask {
    Fullscreen,
    /// Keep the screen on while somebody plays
    Awake(bool),
    /// The page has loaded and wants to know if the window fills the screen
    IsFullscreen,
    Quit,
    /// From the page: what, with which text
    Lan(String, String),
    /// To the page
    Told(String, String),
}

// Text as a JavaScript string.
fn quote(s: &str) -> String {
    let mut o = String::with_capacity(s.len() + 2);
    o.push('"');
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            c if (c as u32) < 0x20 || c == '\u{2028}' || c == '\u{2029}' => o.push_str(&format!("\\u{:04x}", c as u32)),
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

// Fönstret visar bara spelets egna filer, så MIDI får användas utan fråga: då kan man styra spelet från MIDI-enheten redan från start.
// Går det inte frågar WebView2 som vanligt.
#[cfg(windows)]
fn allow_midi(webview: &wry::WebView) {
    use webview2_com::{Microsoft::Web::WebView2::Win32::*, PermissionRequestedEventHandler};
    use wry::WebViewExtWindows;
    let mut token = Default::default();
    let _ = unsafe {
        webview.controller().CoreWebView2().and_then(|core| {
            core.add_PermissionRequested(
                &PermissionRequestedEventHandler::create(Box::new(|_, args| {
                    let Some(args) = args else { return Ok(()) };
                    let mut kind = COREWEBVIEW2_PERMISSION_KIND::default();
                    args.PermissionKind(&mut kind)?;
                    if kind == COREWEBVIEW2_PERMISSION_KIND_MIDI_SYSTEM_EXCLUSIVE_MESSAGES {
                        args.SetState(COREWEBVIEW2_PERMISSION_STATE_ALLOW)?;
                    }
                    Ok(())
                })),
                &mut token,
            )
        })
    };
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let events = EventLoopBuilder::<Ask>::with_user_event().build();
    // Sparad data hamnar bredvid exe-filen (portabelt).
    let data = std::env::current_exe()?.with_file_name("MIDI-BeatData");
    // Spelet öppnas i helskärm. Den som väljer fönster får det nästa gång också: filen finns så länge det valet gäller.
    let window_mark = data.join("windowed");
    let window = WindowBuilder::new()
        .with_title("MIDI-Beat")
        .with_inner_size(tao::dpi::LogicalSize::new(1280.0, 800.0))
        .with_window_icon(window_icon())
        .with_fullscreen((!window_mark.exists()).then(|| Fullscreen::Borderless(None)))
        .build(&events)?;
    let mut context = WebContext::new(Some(data));
    let builder = WebViewBuilder::new(&window);
    // Mot hack: välj det snabba grafikkortet och strypa inte spelet i bakgrunden.
    #[cfg(windows)]
    let builder = {
        use wry::WebViewBuilderExtWindows;
        builder.with_additional_browser_args(
            "--force_high_performance_gpu --disable-background-timer-throttling \
             --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required \
             --disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion",
        )
    };
    // Versus på två enheter över hemnätet (lan.rs).
    let mut lan = lan::Lan::new({
        let proxy = std::sync::Mutex::new(events.create_proxy());
        move |kind, detail| { let _ = proxy.lock().unwrap().send_event(Ask::Told(kind.into(), detail.into())); }
    });
    let webview = builder
        .with_web_context(&mut context)
        .with_custom_protocol("game".into(), serve)
        .with_url("http://game.localhost/index.html")
        .with_autoplay(true)
        // PC-versionen använder Chart Studio; dölj spelets enklare touch-editor.
        .with_initialization_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#bChartEdit,#bChartEdit+.small{display:none!important}';document.head.append(s)})")
        // F11 och knappen Helskärm i menyn.
        .with_initialization_script("window.BBWindow={toggle:()=>window.ipc.postMessage('fs'),ask:()=>window.ipc.postMessage('fs?'),quit:()=>window.ipc.postMessage('quit'),awake:on=>window.ipc.postMessage(on?'awake':'rest')}")
        .with_initialization_script("addEventListener('keydown',e=>{if(e.key==='F11'){e.preventDefault();window.ipc.postMessage('fs')}},true)")
        .with_initialization_script("window.BBLan=Object.fromEntries(['host','find','join','joinAddress','accept','drop','stop','send','sendData','open','look','settings'].map(k=>[k,(v='')=>window.ipc.postMessage('lan '+k+' '+v)]))")
        .with_ipc_handler({
            let proxy = events.create_proxy();
            move |r| {
                let ask = match r.body().strip_prefix("lan ").and_then(|m| m.split_once(' ')) {
                    Some((what, text)) => Ask::Lan(what.into(), text.into()),
                    None if r.body() == "fs" => Ask::Fullscreen,
                    None if r.body() == "fs?" => Ask::IsFullscreen,
                    None if r.body() == "quit" => Ask::Quit,
                    None if r.body() == "awake" => Ask::Awake(true),
                    None if r.body() == "rest" => Ask::Awake(false),
                    None => return,
                };
                let _ = proxy.send_event(ask);
            }
        })
        .build()?;
    #[cfg(windows)]
    allow_midi(&webview);
    events.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(Ask::Lan(what, text)) => lan.call(&what, &text),
            Event::UserEvent(Ask::Told(kind, detail)) => {
                let _ = webview.evaluate_script(&format!("window.__bbLan&&window.__bbLan({},{})", quote(&kind), quote(&detail)));
            }
            Event::UserEvent(Ask::Awake(on)) => keep_awake(on),
            Event::UserEvent(Ask::Fullscreen) => {
                let on = window.fullscreen().is_none();
                window.set_fullscreen(on.then(|| Fullscreen::Borderless(None)));
                // Kan valet inte sparas gäller det ändå tills spelet stängs.
                let _ = if on { std::fs::remove_file(&window_mark) } else { std::fs::write(&window_mark, "") };
                let _ = webview.evaluate_script(&format!("window.__bbFull&&window.__bbFull({on})"));
            }
            Event::UserEvent(Ask::IsFullscreen) => {
                let _ = webview.evaluate_script(&format!("window.__bbFull&&window.__bbFull({})", window.fullscreen().is_some()));
            }
            Event::UserEvent(Ask::Quit) | Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => {
                lan.stop();
                *flow = ControlFlow::Exit
            }
            _ => {}
        }
    })
}
