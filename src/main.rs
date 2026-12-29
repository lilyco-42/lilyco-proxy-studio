use lilyco_proxy_studio::config::AppConfig;
use lilyco_proxy_studio::routes::{build_router, AppState};
use lilyco_proxy_studio::store::Store;
use std::sync::Arc;
use tokio::net::TcpListener;

#[tokio::main]
async fn main() {
    if std::env::args().any(|a| a == "--version" || a == "-V") {
        println!("lilyco-proxy-studio {}", env!("CARGO_PKG_VERSION"));
        return;
    }

    let cfg = Arc::new(AppConfig::load());
    let store = match Store::open(&cfg.db_path) {
        Ok(s) => s,
        Err(err) => {
            eprintln!("failed to open sqlite ledger at {}: {err}", cfg.db_path);
            std::process::exit(1);
        }
    };

    let state = AppState::new(store.clone(), Arc::clone(&cfg));
    let probe_interval = std::env::var("PROXY_STUDIO_PROBE_INTERVAL_SEC")
        .ok()
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(60);
    state
        .health
        .clone()
        .spawn_background(store.clone(), probe_interval);
    state.cursor_dispatcher.clone().spawn_background(store);
    let app = build_router(state);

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
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        match tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()) {
            Ok(mut sig) => {
                sig.recv().await;
            }
            Err(_) => std::future::pending::<()>().await,
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {}
        _ = terminate => {}
    }
    eprintln!("lilyco-proxy-studio: received shutdown signal, draining in-flight requests...");
}
