use lilyco_proxy_studio::config::AppConfig;
use lilyco_proxy_studio::routes::{build_router, AppState};
use lilyco_proxy_studio::store::Store;
use std::sync::Arc;
use tokio::net::TcpListener;

#[tokio::main]
async fn main() {
    let cfg = Arc::new(AppConfig::load());
    let store = match Store::open(&cfg.db_path) {
        Ok(s) => s,
        Err(err) => {
            eprintln!("failed to open sqlite ledger at {}: {err}", cfg.db_path);
            std::process::exit(1);
        }
    };

    let app = build_router(AppState::new(store, Arc::clone(&cfg)));

    let listener = match TcpListener::bind(cfg.bind_addr).await {
        Ok(l) => l,
        Err(err) => {
            eprintln!("failed to bind {}: {err}", cfg.bind_addr);
            std::process::exit(1);
        }
    };

    println!("lilyco-proxy-studio ready: http://{}", cfg.bind_addr);
    println!(
        "OpenAPI 3.1 spec         : http://{}/openapi.json",
        cfg.bind_addr
    );
    println!("Interactive Docs         : http://{}/docs", cfg.bind_addr);
    println!(
        "Demo Clash Verge Sub     : http://{}/sub/demo_token_2026",
        cfg.bind_addr
    );

    if let Err(err) = axum::serve(
        listener,
        app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
    )
    .with_graceful_shutdown(shutdown_signal())
    .await
    {
        eprintln!("server error: {err}");
        std::process::exit(1);
    }
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
}
