"use client";
import { useEffect, useMemo, useState } from "react";
import { useWatchContractEvent } from "wagmi";
import type { Identity } from "@/lib/identity";
import { messages, registry, type ConnectedWallet } from "@/lib/contracts";
import { ADDRESSES } from "@/lib/chain";
import { messageStoreAbi } from "@/lib/abis";
import { eciesEncrypt, eciesDecrypt } from "@/lib/crypto";
import { modeLabel } from "@/lib/notifications";

interface Props { identity: Identity; wallet: ConnectedWallet; }
interface Msg { dir: "in" | "out"; mode: number; text: string; at: number }
type Convos = Record<string, Msg[]>;

const ANON = "anonymous";
const LOCKED = "locked";

function sentKey(me: string) { return `veilbox:sent:${me.toLowerCase()}`; }
function loadSent(me: string): { to: string; text: string; at: number }[] {
  try { return JSON.parse(localStorage.getItem(sentKey(me)) ?? "[]"); } catch { return []; }
}
function appendSent(me: string, entry: { to: string; text: string; at: number }) {
  const arr = loadSent(me);
  arr.push(entry);
  localStorage.setItem(sentKey(me), JSON.stringify(arr));
}
function lastOf(arr: Msg[]): Msg | undefined { return arr.length ? arr[arr.length - 1] : undefined; }

export function Inbox({ identity, wallet }: Props) {
  const me = wallet.account.address;
  const [convos, setConvos] = useState<Convos>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newAddr, setNewAddr] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const map: Convos = {};
      const push = (k: string, m: Msg) => { if (!map[k]) map[k] = []; map[k].push(m); };

      const ids = await messages().read.inboxOf([me]);
      for (const id of ids) {
        try {
          const m = await messages().read.get([id]);
          const mode = Number(m.mode);
          const cp = mode === 2 ? ANON : m.from.toLowerCase();
          let text = "[unable to decrypt]";
          try { text = eciesDecrypt(identity.privateKeyHex, m.ciphertext); } catch { /* keep fallback */ }
          push(cp, { dir: "in", mode, text, at: Number(m.createdAt) });
        } catch {
          push(LOCKED, { dir: "in", mode: 1, text: "🔒 Locked dead-drop — opens later.", at: 0 });
        }
      }

      for (const s of loadSent(me)) {
        push(s.to.toLowerCase(), { dir: "out", mode: 0, text: s.text, at: s.at });
      }

      for (const k of Object.keys(map)) map[k].sort((a, b) => a.at - b.at);
      setConvos(map);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [me]);

  // Live update: when a message addressed to me lands, reload without a manual refresh.
  useWatchContractEvent({
    address: ADDRESSES.messageStore,
    abi: messageStoreAbi,
    eventName: "Sent",
    args: { to: me },
    onLogs() { load(); },
  });

  async function send() {
    if (!selected || selected === ANON || selected === LOCKED || !draft.trim()) return;
    const peer = selected as `0x${string}`;
    const key = await registry().read.getKey([peer]);
    if (key === "0x") return alert("Recipient has no published key yet — they must open Veilbox and set up identity first.");
    const ct = eciesEncrypt(key, draft);
    await messages(wallet).write.send([peer, 0, ct, 0n, false], { account: wallet.account, chain: wallet.chain });
    appendSent(me, { to: peer, text: draft, at: Date.now() });
    setDraft("");
    await load();
  }

  const conversationKeys = useMemo(
    () => Object.keys(convos).sort((a, b) => (lastOf(convos[b])?.at ?? 0) - (lastOf(convos[a])?.at ?? 0)),
    [convos],
  );

  function label(k: string) {
    if (k === ANON) return "Whispers";
    if (k === LOCKED) return "Locked dead-drops";
    return k.slice(0, 6) + "…" + k.slice(-4);
  }

  // ---- Thread view ----
  if (selected) {
    const thread = convos[selected] ?? [];
    const canReply = selected !== ANON && selected !== LOCKED;
    return (
      <div className="space-y-3">
        <button className="text-sm text-neutral-400" onClick={() => { setSelected(null); setDraft(""); }}>← all chats</button>
        <h3 className="font-semibold">{label(selected)}</h3>
        <div className="space-y-2 max-h-[50vh] overflow-y-auto">
          {thread.map((m, i) => (
            <div key={i} className={m.dir === "out" ? "text-right" : ""}>
              <span className={`inline-block px-3 py-2 rounded-2xl max-w-[80%] text-left whitespace-pre-wrap break-words ${m.dir === "out" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-white/5 border border-white/10"}`}>
                <span className="block text-[10px] uppercase opacity-60">
                  {modeLabel(m.mode)}{m.at ? " · " + new Date(m.at).toLocaleString() : ""}
                </span>
                {m.text}
              </span>
            </div>
          ))}
          {thread.length === 0 && <p className="text-neutral-500">No messages yet — say hi.</p>}
        </div>
        {canReply ? (
          <div className="flex gap-2">
            <input className="flex-1 bg-neutral-900 p-2 rounded" value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") send(); }}
              placeholder="Type a message…" />
            <button className="px-4 py-2 btn-accent rounded-full" onClick={send}>Send</button>
          </div>
        ) : (
          <p className="text-xs text-neutral-500">
            {selected === ANON ? "Anonymous senders can't be replied to." : "These dead-drops open later."}
          </p>
        )}
      </div>
    );
  }

  // ---- Conversation list ----
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-400">Your chats, grouped by wallet. Tap one to read and reply.</p>
        <button className="text-sm underline" onClick={load} disabled={loading}>{loading ? "…" : "refresh"}</button>
      </div>
      <div className="flex gap-2">
        <input className="flex-1 bg-neutral-900 p-2 rounded" placeholder="Start a new chat: 0x address"
          value={newAddr} onChange={(e) => setNewAddr(e.target.value)} />
        <button className="px-3 py-2 bg-neutral-700 rounded"
          onClick={() => { if (newAddr.trim()) { setSelected(newAddr.trim().toLowerCase()); setNewAddr(""); } }}>Open</button>
      </div>
      <ul className="divide-y divide-neutral-800">
        {conversationKeys.map((k) => {
          const last = lastOf(convos[k]);
          return (
            <li key={k}>
              <button className="w-full text-left py-3 px-2 rounded hover:bg-neutral-900" onClick={() => setSelected(k)}>
                <div className="flex justify-between">
                  <span className="font-medium">{label(k)}</span>
                  <span className="text-xs text-neutral-500">{last?.at ? new Date(last.at).toLocaleDateString() : ""}</span>
                </div>
                <div className="text-sm text-neutral-400 truncate">{last?.dir === "out" ? "You: " : ""}{last?.text}</div>
              </button>
            </li>
          );
        })}
        {conversationKeys.length === 0 && !loading && <p className="text-neutral-500 py-4">No conversations yet. Start one above.</p>}
      </ul>
    </div>
  );
}
