"use client";
import { useState } from "react";
import type { Identity } from "@/lib/identity";
import { messages, registry, type ConnectedWallet } from "@/lib/contracts";
import { eciesEncrypt, eciesDecrypt } from "@/lib/crypto";

interface Props { identity: Identity; wallet: ConnectedWallet; }

export function TipLine({ identity, wallet }: Props) {
  const me = wallet.account.address;
  const [recipient, setRecipient] = useState("");
  const [msg, setMsg] = useState("");
  const [received, setReceived] = useState<string[]>([]);

  async function sendWhisper() {
    const key = await registry().read.getKey([recipient as `0x${string}`]);
    if (key === "0x") return alert("Recipient has no published key.");
    const ct = eciesEncrypt(key, msg);
    // mode 2 = anonymous whisper: contract does NOT record msg.sender.
    await messages(wallet).write.send([recipient as `0x${string}`, 2, ct, 0n, false], { account: wallet.account, chain: wallet.chain });
    setMsg("");
    alert("Whisper sent. For full anonymity, use a fresh burner wallet to pay gas.");
  }

  async function loadWhispers() {
    const ids = await messages().read.inboxOf([me]);
    const out: string[] = [];
    for (const id of ids) {
      const m = await messages().read.get([id]);
      if (m.mode !== 2) continue;
      try { out.push(eciesDecrypt(identity.privateKeyHex, m.ciphertext)); } catch {}
    }
    setReceived(out);
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-neutral-400">
        Send an encrypted message to anyone&apos;s inbox without revealing who you are. The contract does not
        record the sender — use a fresh burner wallet for true anonymity.
      </p>
      <div className="space-y-2">
        <h3 className="font-semibold">Send an anonymous whisper</h3>
        <p className="text-xs text-amber-400">Use a burner wallet — the gas payer is still on-chain even though the app does not record the sender.</p>
        <input className="w-full bg-neutral-900 p-2 rounded" placeholder="0x recipient inbox" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
        <textarea className="w-full bg-neutral-900 p-2 rounded" placeholder="Your anonymous message" value={msg} onChange={(e) => setMsg(e.target.value)} />
        <button className="px-4 py-2 btn-accent rounded" onClick={sendWhisper}>Send whisper</button>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">My whisper inbox</h3>
        <button className="px-3 py-1 bg-neutral-700 rounded" onClick={loadWhispers}>Load whispers</button>
        <ul className="space-y-2">
          {received.map((t, i) => <li key={i} className="bg-neutral-800 p-3 rounded">{t}</li>)}
        </ul>
      </div>
    </div>
  );
}
