"use client";
import { useEffect, useState } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useSignMessage,
  useWalletClient,
  useSwitchChain,
} from "wagmi";
import { Providers } from "./providers";
import { deriveIdentityFromSignature, IDENTITY_MESSAGE, type Identity } from "@/lib/identity";
import { registry } from "@/lib/contracts";
import { ritual } from "@/lib/chain";
import { DM } from "./components/DM";
import { DeadDrop } from "./components/DeadDrop";
import { Broadcast } from "./components/Broadcast";
import { TipLine } from "./components/TipLine";
import { Notifications } from "./components/Notifications";
import { Inbox } from "./components/Inbox";
import { DecryptText } from "./components/DecryptText";
import { Background } from "./components/Background";

type Tab = "inbox" | "dm" | "deaddrop" | "broadcast" | "tipline";

function Hero({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <main className="relative min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center">
      <p className="rise font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--muted)]">{label}</p>
      <h1 className="rise mt-5 font-serif italic text-7xl md:text-8xl tracking-tight" style={{ animationDelay: "0.06s" }}>
        Veilbox
      </h1>
      <div className="rise mt-5" style={{ animationDelay: "0.16s" }}>{children}</div>
    </main>
  );
}

function App() {
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, error: connectError, isPending, variables } = useConnect();
  const { disconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();
  const { data: wallet } = useWalletClient();
  const { switchChain, error: switchError, isPending: isSwitching } = useSwitchChain();
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [tab, setTab] = useState<Tab>("inbox");
  const [mounted, setMounted] = useState(false);
  const [showWallets, setShowWallets] = useState(false);
  const [deriving, setDeriving] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);

  useEffect(() => { setMounted(true); }, []);

  // Auto-switch to Ritual whenever the wallet is connected on the wrong chain.
  useEffect(() => {
    if (isConnected && chainId !== undefined && chainId !== ritual.id) {
      switchChain({ chainId: ritual.id });
    }
  }, [isConnected, chainId, switchChain]);

  async function setupIdentity() {
    setIdentityError(null);
    setDeriving(true);
    try {
      // Only the signature is required to enter the app.
      const sig = await signMessageAsync({ message: IDENTITY_MESSAGE });
      const id = deriveIdentityFromSignature(sig);
      setIdentity(id);

      // Register the public key on-chain in the background. This triggers a
      // transaction (gas estimation + send) which can hang or be rejected in
      // some browsers/wallets — it must never block entry into the app.
      if (wallet) {
        registry(wallet)
          .write.register([id.publicKeyHex], { account: wallet.account, chain: wallet.chain })
          .catch((e) => console.warn("Key registration skipped:", e));
      }
    } catch (e) {
      setIdentityError(e instanceof Error ? e.message : "Failed to derive identity.");
    } finally {
      setDeriving(false);
    }
  }

  if (!mounted) {
    return <Hero label="Ritual · Chain 1979"><p className="font-mono text-sm text-[var(--muted)]">Loading…</p></Hero>;
  }

  if (!isConnected) {
    // Prefer EIP-6963 discovered wallets (each installed extension gets its own
    // connector). The generic "injected" connector targets window.ethereum, which
    // hangs in Chrome when multiple wallet extensions fight over it. Only fall back
    // to it when no specific wallet was discovered.
    const discovered = connectors.filter((c) => c.type === "injected" && c.id !== "injected");
    const generic = connectors.find((c) => c.id === "injected");
    const options = discovered.length > 0 ? discovered : generic ? [generic] : [];
    const noWallet = options.length === 0;
    const pendingId = (variables?.connector as { id?: string } | undefined)?.id;
    // A single wallet: connect directly. Multiple: reveal a picker on click.
    const openPicker = () => {
      if (options.length === 1) connect({ connector: options[0] });
      else setShowWallets(true);
    };
    return (
      <Hero label="Ritual · Chain 1979">
        <DecryptText text="Encrypted messaging on Ritual." className="block font-mono text-sm md:text-base text-[var(--muted)]" />
        <button
          className="btn-accent mt-8 rounded-full px-7 py-3 disabled:opacity-50"
          disabled={isPending || noWallet}
          onClick={openPicker}
        >
          {isPending ? "Connecting…" : "Connect wallet"}
        </button>
        {noWallet && (
          <p className="mt-4 font-mono text-xs text-[var(--muted)]">
            No browser wallet detected. Install MetaMask, or open this site inside your wallet&apos;s browser.
          </p>
        )}
        {connectError && (
          <p className="mt-4 font-mono text-xs text-red-400">{connectError.message}</p>
        )}

        {showWallets && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-6"
            onClick={() => setShowWallets(false)}
          >
            <div
              className="glass w-full max-w-xs rounded-2xl p-5 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--muted)]">
                  Choose a wallet
                </p>
                <button
                  className="font-mono text-xs text-[var(--muted)] hover:text-[var(--text)] transition-colors"
                  onClick={() => setShowWallets(false)}
                >
                  Close
                </button>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                {options.map((connector) => {
                  const icon = (connector as { icon?: string }).icon;
                  const isThis = isPending && pendingId === connector.id;
                  return (
                    <button
                      key={connector.id}
                      className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3 text-left transition-colors hover:bg-white/5 disabled:opacity-50"
                      disabled={isPending}
                      onClick={() => connect({ connector })}
                    >
                      {icon && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={icon} alt="" className="h-6 w-6 rounded-md" />
                      )}
                      <span className="flex-1 text-sm">{connector.name}</span>
                      {isThis && (
                        <span className="font-mono text-xs text-[var(--muted)]">Connecting…</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Hero>
    );
  }

  if (chainId !== ritual.id) {
    return (
      <Hero label="Wrong network">
        <p className="text-[var(--muted)] mb-5">
          {isSwitching ? "Switching to Ritual Testnet…" : "Veilbox runs on Ritual Testnet (chain 1979)."}
        </p>
        <button
          className="btn-accent rounded-full px-7 py-3 disabled:opacity-50"
          disabled={isSwitching}
          onClick={() => switchChain({ chainId: ritual.id })}
        >
          {isSwitching ? "Switching…" : "Switch to Ritual"}
        </button>
        {switchError && (
          <p className="mt-4 font-mono text-xs text-red-400">{switchError.message}</p>
        )}
      </Hero>
    );
  }

  if (!wallet) {
    return <Hero label="Ritual · Chain 1979"><p className="font-mono text-sm text-[var(--muted)]">Loading wallet…</p></Hero>;
  }

  if (!identity) {
    return (
      <Hero label="Almost there">
        <DecryptText text="Derive your encryption identity to continue." className="block font-mono text-sm text-[var(--muted)]" />
        <p className="mt-3 font-mono text-xs text-[var(--muted)]/70">{address?.slice(0, 6)}…{address?.slice(-4)}</p>
        <button
          className="btn-accent mt-7 rounded-full px-7 py-3 disabled:opacity-50"
          disabled={deriving}
          onClick={setupIdentity}
        >
          {deriving ? "Check your wallet…" : "Derive identity"}
        </button>
        {identityError && (
          <p className="mt-4 font-mono text-xs text-red-400">{identityError}</p>
        )}
      </Hero>
    );
  }

  const tabs: [Tab, string][] = [["inbox", "Inbox"], ["dm", "DM"], ["deaddrop", "Dead-drop"], ["broadcast", "Broadcast"], ["tipline", "Whisper"]];
  return (
    <main className="relative mx-auto max-w-3xl px-5 py-8">
      <header className="rise flex items-center justify-between">
        <h1 className="font-serif italic text-3xl tracking-tight">Veilbox</h1>
        <button className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
          onClick={() => disconnect()}>Disconnect</button>
      </header>

      <nav className="rise glass mt-6 inline-flex flex-wrap gap-1 rounded-full p-1" style={{ animationDelay: "0.06s" }}>
        {tabs.map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
              tab === t ? "bg-[var(--accent)] text-[var(--accent-ink)] font-medium" : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}>
            {label}
          </button>
        ))}
      </nav>

      <section className="rise mt-7 glass rounded-2xl p-5" style={{ animationDelay: "0.12s" }}>
        {address && <Notifications me={address} />}
        {tab === "inbox" && <Inbox identity={identity} wallet={wallet} />}
        {tab === "dm" && <DM identity={identity} wallet={wallet} />}
        {tab === "deaddrop" && <DeadDrop identity={identity} wallet={wallet} />}
        {tab === "broadcast" && <Broadcast identity={identity} wallet={wallet} />}
        {tab === "tipline" && <TipLine identity={identity} wallet={wallet} />}
      </section>

      <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--muted)]/60">
        End-to-end encrypted · Ritual chain 1979
      </p>
    </main>
  );
}

export default function Page() {
  return (
    <Providers>
      <Background />
      <App />
    </Providers>
  );
}
