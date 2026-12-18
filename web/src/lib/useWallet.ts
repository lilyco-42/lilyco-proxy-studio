import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE } from "../api";
import { type WalletBalance, type WalletStatus, showWallet, wallet } from "./wallet";

export function useWallet(subToken: string, includeMembership: boolean) {
  const [walletStatus, setWalletStatus] = useState<WalletStatus | null>(null);
  const [walletBalance, setWalletBalance] = useState<WalletBalance | null>(null);
  const [walletError, setWalletError] = useState(false);
  const [ecoPoints, setEcoPoints] = useState<number | null>(null);
  const refreshId = useRef(0);
  const [ledger, setLedger] = useState<{ id: number; note: string; delta: number; created_at: number }[]>([]);

  const refreshWallet = useCallback(async () => {
    const id = ++refreshId.current;
    async function loadWallet() {
      if (!showWallet || !subToken) return;
      const status = await wallet.status();
      const balance = status.mode !== "disabled" && subToken ? await wallet.balance(subToken) : null;
      if (id !== refreshId.current) return;
      setWalletStatus(status);
      setWalletBalance(balance);
      setWalletError(false);
    }
    async function loadMembership() {
      if (!subToken || !includeMembership) return;
      const res = await fetch(`${API_BASE}/api/v1/ecosystem/wallet`, {
        headers: { Authorization: `Bearer ${subToken.trim()}` }, cache: "no-store",
      });
      if (!res.ok) throw new Error("会员余额不可用");
      const data = await res.json();
      if (!data.ok || !Number.isSafeInteger(data.paid_points)) throw new Error("会员余额不可用");
      if (id !== refreshId.current) return;
      setEcoPoints(data.paid_points);
      setLedger(Array.isArray(data.ledger) ? data.ledger : []);
    }
    const [primary, membership] = await Promise.allSettled([loadWallet(), loadMembership()]);
    if (id !== refreshId.current) return;
    if (primary.status === "rejected") {
      setWalletError(true);
      setWalletBalance(null);
    }
    if (membership.status === "rejected") {
      setEcoPoints(null);
      setLedger([]);
    }
    if (primary.status === "rejected" || membership.status === "rejected") throw new Error("余额刷新失败");
  }, [subToken, includeMembership]);

  useEffect(() => {
    void refreshWallet().catch(() => {});
    return () => { refreshId.current++; };
  }, [refreshWallet]);

  return { walletStatus, walletBalance, walletError, refreshWallet, ecoPoints, setEcoPoints, ledger };
}
