import { defineChain } from "viem";

export const ritual = defineChain({
  id: 1979,
  name: "Ritual Testnet",
  nativeCurrency: { name: "Ritual", symbol: "RITUAL", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.ritualfoundation.org"] } },
  blockExplorers: { default: { name: "Ritual Explorer", url: "https://explorer.ritualfoundation.org" } },
});

// Deployed to Ritual testnet (Phase 6, 2026-06-22).
export const ADDRESSES = {
  keyRegistry: "0xf0dbdc0dd537cdb08de78a2c0a0a95d470f8400c",
  messageStore: "0x7e5ff8b559b37834db104a15225e5877b5576b0e",
  broadcastStore: "0x63620cfc365ea9f0089dd6dfde087e0674abc9df",
} as const;
