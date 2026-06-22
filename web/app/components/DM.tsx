"use client";
import { useState } from "react";
import type { Identity } from "@/lib/identity";
import { messages, registry, type ConnectedWallet } from "@/lib/contracts";
import { eciesEncrypt, eciesDecrypt } from "@/lib/crypto";

interface Props { identity: Identity; wallet: ConnectedWallet; }
interface Thread { id: bigint; from: string; to: string; text: string; at: number; }

export function DM({ identity, wallet }: Props) {
  const [peer, setPeer] = useState("");
  const [draft, setDraft] = useState("");
  const [thread, setThread] = useState<Thread[]>([]);
  const me = wallet.account!.address;

  async function send() {
    const peerKey = await registry().read.getKey([peer as `0x${string}`]);
    if (peerKey === "0x") return alert("Recipient has no published key yet.");
    const ct = eciesEncrypt(peerKey, draft);
    await messages(wallet).write.send([peer as `0x${string}`, 0, ct, 0n, false], { account: wallet.account, chain: wallet.chain });
    setDraft("");
    await load();
  }

  async function load() {
    const inbox = await messages().read.inboxOf([me]);
    const sent = await messages().read.sentBy([me]);
    const ids = [...inbox, ...sent];
    const out: Thread[] = [];
    for (const id of ids) {
      const m = await messages().read.get([id]);
      const counterparty = m.from.toLowerCase() === me.toLowerCase() ? m.to : m.from;
      if (counterparty.toLowerCase() !== peer.toLowerCase()) continue;
      let text = "[unable to decrypt]";
      try { text = eciesDecrypt(identity.privateKeyHex, m.ciphertext); } catch {}
      out.push({ id, from: m.from, to: m.to, text, at: Number(m.createdAt) });
    }
    out.sort((a, b) => a.at - b.at);
    setThread(out);
  }

  return (
    <div>
      <p className="text-sm text-neutral-400 mb-3">
        Private two-way chat between two wallets. Both sides must have set up identity; each message is
        end-to-end encrypted to the recipient&apos;s key.
      </p>
      <input className="w-full bg-neutral-900 p-2 rounded" placeholder="0x recipient address"
        value={peer} onChange={(e) => setPeer(e.target.value)} />
      <button className="mt-2 px-3 py-1 bg-neutral-700 rounded" onClick={load}>Load thread</button>
      <div className="mt-4 space-y-2">
        {thread.map((m) => (
          <div key={m.id.toString()} className={m.from.toLowerCase() === me.toLowerCase() ? "text-right" : ""}>
            <span className="inline-block bg-neutral-800 px-3 py-1 rounded">{m.text}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-neutral-500">Messages you send are encrypted to the recipient only, so your own sent bubbles show as undecryptable.</p>
      <div className="mt-4 flex gap-2">
        <input className="flex-1 bg-neutral-900 p-2 rounded" value={draft}
          onChange={(e) => setDraft(e.target.value)} placeholder="Encrypted message…" />
        <button className="px-4 py-2 btn-accent rounded" onClick={send}>Send</button>
      </div>
    </div>
  );
}
