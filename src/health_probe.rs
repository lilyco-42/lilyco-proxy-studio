//! 服务端主动节点健康巡检与熔断自愈引擎：
//! - 定时探测每个节点的真实连通性与延迟（TCP RTT / UDP QUIC 探活）
//! - 连续失败达到阈值自动摘除坏节点并写入审计日志
//! - 节点恢复后自动重新上架，同时实时更新 SQLite 中的 `latency_ms`

use crate::store::{NodeRecord, Store};
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use std::net::SocketAddr;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tokio::net::{lookup_host, TcpStream, UdpSocket};
use utoipa::ToSchema;

const EVICT_AFTER_FAILURES: u32 = 3;

#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct NodeProbeResult {
    pub node_id: i64,
    pub name: String,
    pub reachable: bool,
    pub latency_ms: i64,
    pub action: String,
}

#[derive(Clone, Default)]
pub struct HealthTracker {
    state: Arc<Mutex<TrackerInner>>,
}

#[derive(Default)]
struct TrackerInner {
    fail_streaks: HashMap<i64, u32>,
    auto_evicted: HashSet<i64>,
    last_tested_at: Option<String>,
}

impl HealthTracker {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn last_tested_at(&self) -> Option<String> {
        self.state
            .lock()
            .ok()
            .and_then(|s| s.last_tested_at.clone())
    }

    /// 对单个节点执行真实网络探测（TCP 三次握手或 UDP QUIC Version Negotiation 探活）。
    pub async fn probe_node(node: &NodeRecord) -> Result<i64, String> {
        let target = format!("{}:{}", node.host.trim(), node.port);
        let addrs: Vec<SocketAddr> =
            tokio::time::timeout(Duration::from_secs(2), lookup_host(&target))
                .await
                .map_err(|_| "dns timeout".to_string())?
                .map_err(|e| format!("dns error: {e}"))?
                .collect();
        let addr = addrs
            .into_iter()
            .next()
            .ok_or_else(|| "no resolved address".to_string())?;

        if node.protocol.eq_ignore_ascii_case("hysteria2")
            || node.protocol.eq_ignore_ascii_case("tuic")
        {
            probe_quic_udp(addr).await
        } else {
            probe_tcp(addr).await
        }
    }

    /// 立即巡检所有节点，更新真实延迟并执行坏节点摘除 / 恢复自愈。
    pub async fn probe_all(&self, store: &Store, evict_threshold: u32) -> Vec<NodeProbeResult> {
        let nodes = match store.list_nodes(false) {
            Ok(list) => list,
            Err(_) => return Vec::new(),
        };

        let mut results = Vec::with_capacity(nodes.len());
        for node in nodes {
            // Skip manually disabled nodes unless we were the ones who auto-evicted them
            let was_auto_evicted = self
                .state
                .lock()
                .map(|s| s.auto_evicted.contains(&node.id))
                .unwrap_or(false);
            if !node.enabled && !was_auto_evicted {
                continue;
            }

            match Self::probe_node(&node).await {
                Ok(rtt_ms) => {
                    let mut action = "healthy".to_string();
                    let _ = store.update_node_latency(node.id, rtt_ms.max(1));
                    if let Ok(mut inner) = self.state.lock() {
                        inner.fail_streaks.remove(&node.id);
                        if inner.auto_evicted.remove(&node.id) {
                            let _ = store.toggle_node(node.id, true);
                            store.record_audit(
                                "node.auto_recover",
                                &node.name,
                                &format!("recovered ({rtt_ms}ms)"),
                            );
                            action = "recovered".to_string();
                        }
                    }
                    results.push(NodeProbeResult {
                        node_id: node.id,
                        name: node.name,
                        reachable: true,
                        latency_ms: rtt_ms.max(1),
                        action,
                    });
                }
                Err(reason) => {
                    let mut action = format!("warn:{reason}");
                    let mut should_evict = false;
                    if let Ok(mut inner) = self.state.lock() {
                        let streak = inner.fail_streaks.entry(node.id).or_insert(0);
                        *streak = streak.saturating_add(1);
                        if *streak >= evict_threshold.max(1) && node.enabled {
                            should_evict = true;
                            inner.auto_evicted.insert(node.id);
                        }
                    }
                    let _ = store.update_node_latency(node.id, 9999);
                    if should_evict {
                        let _ = store.toggle_node(node.id, false);
                        store.record_audit(
                            "node.auto_evict",
                            &node.name,
                            &format!("evicted after failures: {reason}"),
                        );
                        action = "evicted".to_string();
                    }
                    results.push(NodeProbeResult {
                        node_id: node.id,
                        name: node.name,
                        reachable: false,
                        latency_ms: 9999,
                        action,
                    });
                }
            }
        }
        if let Ok(mut inner) = self.state.lock() {
            inner.last_tested_at = Some(chrono::Utc::now().to_rfc3339());
        }
        results
    }

    /// 启动后台定时巡检循环（默认每 60 秒）。
    pub fn spawn_background(self, store: Store, interval_secs: u64) {
        let secs = interval_secs.max(15);
        tokio::spawn(async move {
            let mut ticker = tokio::time::interval(Duration::from_secs(secs));
            ticker.tick().await; // initial immediate tick skipped for fast boot
            loop {
                ticker.tick().await;
                let _ = self.probe_all(&store, EVICT_AFTER_FAILURES).await;
            }
        });
    }
}

async fn probe_tcp(addr: SocketAddr) -> Result<i64, String> {
    let t0 = Instant::now();
    tokio::time::timeout(Duration::from_secs(2), TcpStream::connect(addr))
        .await
        .map_err(|_| "tcp timeout".to_string())?
        .map_err(|e| format!("tcp connect failed: {e}"))?;
    Ok(t0.elapsed().as_millis() as i64)
}

async fn probe_quic_udp(addr: SocketAddr) -> Result<i64, String> {
    let bind_addr = if addr.is_ipv6() {
        "[::]:0"
    } else {
        "0.0.0.0:0"
    };
    let sock = UdpSocket::bind(bind_addr)
        .await
        .map_err(|e| format!("udp bind failed: {e}"))?;
    sock.connect(addr)
        .await
        .map_err(|e| format!("udp connect failed: {e}"))?;

    // RFC 9000 §6 QUIC Version Negotiation probe (reserved version 0x0a0a0a0a elicits a fast VN reply from any live QUIC/Hysteria2 server)
    let mut pkt = [0u8; 1200];
    pkt[0] = 0xc0; // Long header
    pkt[1..5].copy_from_slice(&[0x0a, 0x0a, 0x0a, 0x0a]); // Reserved version -> Version Negotiation
    pkt[5] = 8; // DCID len
    pkt[6..14].copy_from_slice(&[0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88]);
    pkt[14] = 8; // SCID len
    pkt[15..23].copy_from_slice(&[0x88, 0x77, 0x66, 0x55, 0x44, 0x33, 0x22, 0x11]);

    let t0 = Instant::now();
    sock.send(&pkt)
        .await
        .map_err(|e| format!("udp send failed: {e}"))?;
    let mut buf = [0u8; 1500];
    tokio::time::timeout(Duration::from_millis(1800), sock.recv(&mut buf))
        .await
        .map_err(|_| "udp/quic timeout".to_string())?
        .map_err(|e| format!("udp recv failed: {e}"))?;
    Ok(t0.elapsed().as_millis() as i64)
}
