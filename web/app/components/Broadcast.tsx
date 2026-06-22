"use client";
import { useState } from "react";
import type { Identity } from "@/lib/identity";
import { broadcasts, registry, type ConnectedWallet } from "@/lib/contracts";
import { hybridEncrypt, hybridDecrypt } from "@/lib/crypto";

interface Props { identity: Identity; wallet: ConnectedWallet; }

export function Broadcast({ identity, wallet }: Props) {
  const me = wallet.account!.address;
  const [authorToSub, setAuthorToSub] = useState("");
  const [msg, setMsg] = useState("");
  const [feed, setFeed] = useState<string[]>([]);

  async function subscribe() {
    await broadcasts(wallet).write.subscribe([authorToSub as `0x${string}`], { account: wallet.account, chain: wallet.chain });
    alert("Subscribed. Ask the author to publish — they'll wrap a key for you.");
  }

  async function publish() {
    const subs = await broadcasts().read.subscribersOf([me]);
    const pubHexes: string[] = [];
    const validSubs: `0x${string}`[] = [];
    for (const s of subs) {
      const k = await registry().read.getKey([s]);
      if (k !== "0x") { pubHexes.push(k); validSubs.push(s); }
    }
    if (validSubs.length === 0) return alert("No subscribers with published keys.");
    const { body, wrapped } = await hybridEncrypt(msg, pubHexes);
    await broadcasts(wallet).write.publish([body, validSubs, wrapped], { account: wallet.account, chain: wallet.chain });
    setMsg("");
  }

  async function loadFrom(author: string) {
    const ids = await broadcasts().read.broadcastsByAuthor([author as `0x${string}`]);
    const out: string[] = [];
    for (const id of ids) {
      const wrapped = await broadcasts().read.wrappedKeyFor([id, me]);
      if (wrapped === "0x") continue;
      const b = await broadcasts().read.getBroadcast([id]);
      try { out.push(await hybridDecrypt(identity.privateKeyHex, b.body, wrapped)); } catch {}
    }
    setFeed(out);
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-neutral-400">
        Publish one encrypted message to many subscribers. Only your subscribers&apos; keys can decrypt it
        (hybrid AES + per-subscriber ECIES).
      </p>
      <div className="space-y-2">
        <h3 className="font-semibold">Publish to your subscribers</h3>
        <textarea className="w-full bg-neutral-900 p-2 rounded" placeholder="Broadcast message" value={msg} onChange={(e) => setMsg(e.target.value)} />
        <button className="px-4 py-2 btn-accent rounded" onClick={publish}>Publish</button>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">Subscribe / read</h3>
        <input className="w-full bg-neutral-900 p-2 rounded" placeholder="0x author address" value={authorToSub} onChange={(e) => setAuthorToSub(e.target.value)} />
        <div className="flex gap-2">
          <button className="px-3 py-1 bg-neutral-700 rounded" onClick={subscribe}>Subscribe</button>
          <button className="px-3 py-1 bg-neutral-700 rounded" onClick={() => loadFrom(authorToSub)}>Load feed</button>
        </div>
        <ul className="space-y-2">
          {feed.map((t, i) => <li key={i} className="bg-neutral-800 p-3 rounded">{t}</li>)}
        </ul>
      </div>
    </div>
  );
}
