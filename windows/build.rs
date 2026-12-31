fn main() {
    // The EXE embeds the web files. Changing any of them must refresh the Windows build.
    println!("cargo:rerun-if-changed=../app/src/main/assets/www");
    println!("cargo:rerun-if-changed=icon.ico");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        winresource::WindowsResource::new().set_icon("icon.ico").compile().unwrap();
    }
}
