# Veilbox

Encrypted messaging on **Ritual Chain** (testnet, chain id `1979`). One app, five
modes on a shared `encrypt → store on-chain → decrypt` engine:

- **Inbox** — WhatsApp-style chat: conversations grouped by wallet, reply inline, live updates.
- **DM** — two-way end-to-end encrypted chat.
- **Dead-drop** — one-way sealed message, optional time-lock / claim-once.
- **Broadcast** — one encrypted message to many subscribers (hybrid AES + per-subscriber ECIES).
- **Whisper** — anonymous encrypted message to any inbox (use a burner wallet for anonymity).

Encryption is client-side ECIES (secp256k1) to each user's published public key,
which is derived deterministically from a wallet signature. Browser notifications
fire on incoming messages.

## Layout

- `web/` — Next.js frontend (this is what deploys to Vercel).
- `contracts/` — Hardhat (Solidity) contracts. Not deployed to Vercel.

## Deployed contracts (Ritual testnet)

| Contract | Address |
|---|---|
| KeyRegistry | `0xf0dbdc0dd537cdb08de78a2c0a0a95d470f8400c` |
| MessageStore | `0x7e5ff8b559b37834db104a15225e5877b5576b0e` |
| BroadcastStore | `0x63620cfc365ea9f0089dd6dfde087e0674abc9df` |

Addresses are hardcoded in `web/lib/chain.ts`. **No environment variables are required.**

## Local development

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build      # production build (run this before deploying)
```

Add the Ritual network to your wallet (RPC `https://rpc.ritualfoundation.org`,
chain id `1979`, symbol `RITUAL`) — the app also offers a one-click "Switch to Ritual".

## Deploy to Vercel

The Next.js app lives in a subdirectory, so set the **Root Directory** accordingly.

**Dashboard:**
1. Import the repository in Vercel.
2. **Root Directory** → `apps/veilbox/web`.
3. Framework preset: **Next.js** (auto-detected). Build `next build`, install `npm install`.
4. No environment variables needed.
5. Deploy.

**CLI:**
```bash
cd apps/veilbox/web
npx vercel          # preview
npx vercel --prod   # production
```

## Contracts (optional, already deployed)

```bash
cd contracts
npm install
npm test
# redeploy (needs a funded testnet key in contracts/.env):
npm run deploy:ritual
```
If you redeploy, update the addresses in `web/lib/chain.ts`.
