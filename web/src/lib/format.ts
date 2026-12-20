import { toast } from "sonner";

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(idx >= 2 ? 2 : 0)} ${units[idx]}`;
}

export function formatBps(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return "0 bps";
  const units = ["bps", "Kbps", "Mbps", "Gbps"];
  let idx = 0;
  let val = bps;
  while (val >= 1000 && idx < units.length - 1) {
    val /= 1000;
    idx += 1;
  }
  return `${val.toFixed(idx >= 2 ? 2 : val >= 100 ? 0 : 1)} ${units[idx]}`;
}

export function formatRelativeTime(unixSec: number, nowSec = Math.floor(Date.now() / 1000)): string {
  if (!unixSec) return "未知";
  const delta = Math.max(0, nowSec - unixSec);
  if (delta < 10) return "刚刚";
  if (delta < 60) return `${delta} 秒前`;
  if (delta < 3600) return `${Math.floor(delta / 60)} 分钟前`;
  if (delta < 86400) return `${Math.floor(delta / 3600)} 小时前`;
  return `${Math.floor(delta / 86400)} 天前`;
}

export function formatDate(unixSec: number): string {
  if (!unixSec) return "长期有效";
  return new Date(unixSec * 1000).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatDateTime(unixSec: number): string {
  if (!unixSec) return "-";
  return new Date(unixSec * 1000).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function copyText(text: string, label: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`已复制${label}`);
    return true;
  } catch {
    toast.error("复制失败，请手动选中复制");
    return false;
  }
}
