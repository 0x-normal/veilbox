"use client";
import { useEffect, useState } from "react";
import { useWatchContractEvent } from "wagmi";
import { ADDRESSES } from "@/lib/chain";
import { messageStoreAbi } from "@/lib/abis";
import { messages } from "@/lib/contracts";
import { notify, requestNotificationPermission, modeLabel } from "@/lib/notifications";

export function Notifications({ me }: { me: `0x${string}` }) {
  const [count, setCount] = useState(0);
  const seenKey = `veilbox:lastSeen:${me.toLowerCase()}`;

  // Ask for browser-notification permission once.
  useEffect(() => { requestNotificationPermission(); }, []);

  // On mount, surface messages that arrived since this device last looked.
  useEffect(() => {
    (async () => {
      try {
        const ids = await messages().read.inboxOf([me]);
        const lastSeen = Number(localStorage.getItem(seenKey) ?? "0");
        const fresh = ids.length - lastSeen;
        if (fresh > 0) setCount((c) => c + fresh);
      } catch { /* RPC may not support getLogs/reads; ignore */ }
    })();
  }, [me, seenKey]);

  // Live: fire on new messages addressed to me.
  useWatchContractEvent({
    address: ADDRESSES.messageStore,
    abi: messageStoreAbi,
    eventName: "Sent",
    args: { to: me },
    onLogs(logs) {
      setCount((c) => c + logs.length);
      for (const log of logs) {
        const mode = Number((log as unknown as { args?: { mode?: bigint | number } }).args?.mode ?? 0);
        notify("Veilbox", `New ${modeLabel(mode)} received — open Veilbox to read it.`);
      }
    },
  });

  async function dismiss() {
    try {
      const ids = await messages().read.inboxOf([me]);
      localStorage.setItem(seenKey, String(ids.length));
    } catch { /* ignore */ }
    setCount(0);
  }

  if (count === 0) return null;
  return (
    <div className="mb-4 flex items-center justify-between rounded-xl glass px-4 py-2" style={{ borderColor: "color-mix(in srgb, var(--accent) 35%, transparent)" }}>
      <span>🔔 You have {count} new message{count > 1 ? "s" : ""}. Open the Inbox tab to read.</span>
      <button className="text-sm text-neutral-300 underline" onClick={dismiss}>dismiss</button>
    </div>
  );
}
