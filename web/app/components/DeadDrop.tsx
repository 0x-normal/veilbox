"use client";
import { useState } from "react";
import type { Identity } from "@/lib/identity";
import { messages, registry, type ConnectedWallet } from "@/lib/contracts";
import { eciesEncrypt, eciesDecrypt } from "@/lib/crypto";

interface Props { identity: Identity; wallet: ConnectedWallet; }
interface Drop { id: bigint; text: string; unlockAt: number; claimed: boolean; }

export function DeadDrop({ identity, wallet }: Props) {
  const [to, setTo] = useState("");
  const [msg, setMsg] = useState("");
  const [unlock, setUnlock] = useState(""); // datetime-local
  const [claimOnce, setClaimOnce] = useState(true);
  const [drops, setDrops] = useState<Drop[]>([]);
  const me = wallet.account!.address;

  async function seal() {
    const key = await registry().read.getKey([to as `0x${string}`]);
    if (key === "0x") return alert("Recipient has no published key yet.");
    const ct = eciesEncrypt(key, msg);
    // Ritual block.timestamp is in milliseconds, so unlockAt must be ms too.
    const unlockAt = unlock ? BigInt(new Date(unlock).getTime()) : 0n;
    await messages(wallet).write.send([to as `0x${string}`, 1, ct, unlockAt, claimOnce], { account: wallet.account, chain: wallet.chain });
    setMsg("");
  }

  async function loadInbox() {
    const ids = await messages().read.inboxOf([me]);
    const out: Drop[] = [];
    for (const id of ids) {
      try {
        const m = await messages().read.get([id]);
        if (m.mode !== 1) continue;
        out.push({ id, text: eciesDecrypt(identity.privateKeyHex, m.ciphertext), unlockAt: Number(m.unlockAt), claimed: m.claimed });
      } catch { /* locked or undecryptable */ }
    }
    setDrops(out);
  }

  async function claim(id: bigint) {
    await messages(wallet).write.claim([id], { account: wallet.account, chain: wallet.chain });
    await loadInbox();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-400">
        Leave a one-way sealed message for an address. Optionally time-lock it (opens after a chosen
        moment) or make it claim-once.
      </p>
      <div className="space-y-2">
        <input className="w-full bg-neutral-900 p-2 rounded" placeholder="0x recipient" value={to} onChange={(e) => setTo(e.target.value)} />
        <textarea className="w-full bg-neutral-900 p-2 rounded" placeholder="Sealed message" value={msg} onChange={(e) => setMsg(e.target.value)} />
        <label className="block text-sm text-neutral-400">Opens at (optional)
          <input type="datetime-local" className="block bg-neutral-900 p-2 rounded mt-1" value={unlock} onChange={(e) => setUnlock(e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={claimOnce} onChange={(e) => setClaimOnce(e.target.checked)} /> Claim once
        </label>
        <button className="px-4 py-2 btn-accent rounded" onClick={seal}>Seal &amp; drop</button>
      </div>
      <button className="px-3 py-1 bg-neutral-700 rounded" onClick={loadInbox}>Load my drops</button>
      <ul className="space-y-2">
        {drops.map((d) => (
          <li key={d.id.toString()} className="bg-neutral-800 p-3 rounded">
            <div>{d.text}</div>
            <div className="text-xs text-neutral-400">{d.claimed ? "claimed" : <button className="underline" onClick={() => claim(d.id)}>claim</button>}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
