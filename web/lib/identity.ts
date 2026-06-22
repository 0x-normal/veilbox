import { keccak256 } from "viem";
import { PrivateKey } from "eciesjs";

export const IDENTITY_MESSAGE = "Veilbox identity key v1";

export interface Identity {
  privateKeyHex: `0x${string}`;
  publicKeyHex: `0x${string}`;
}

/** Deterministically derive a secp256k1 identity keypair from a wallet signature. */
export function deriveIdentityFromSignature(signature: string): Identity {
  const seed = keccak256(signature as `0x${string}`); // 0x + 64 hex chars
  const h = seed.slice(2);
  const secret = new Uint8Array(32);
  for (let i = 0; i < 32; i++) secret[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  const sk = new PrivateKey(secret);
  return {
    privateKeyHex: ("0x" + sk.toHex()) as `0x${string}`,
    publicKeyHex: ("0x" + sk.publicKey.toHex()) as `0x${string}`,
  };
}
