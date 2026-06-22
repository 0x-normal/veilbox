import { encrypt as ecEncrypt, decrypt as ecDecrypt } from "eciesjs";

const enc = new TextEncoder();
const dec = new TextDecoder();

function toHex(bytes: Uint8Array): `0x${string}` {
  let s = "";
  for (const b of bytes) s += b.toString(16).padStart(2, "0");
  return ("0x" + s) as `0x${string}`;
}
function fromHex(hex: string): Uint8Array {
  const h = hex.replace(/^0x/, "");
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** ECIES-encrypt a UTF-8 string to a public key (hex). Returns 0x-hex ciphertext. */
export function eciesEncrypt(pubHex: string, plaintext: string): `0x${string}` {
  const ct = ecEncrypt(pubHex.replace(/^0x/, ""), enc.encode(plaintext));
  return toHex(ct);
}

/** ECIES-decrypt 0x-hex ciphertext with a private key (hex). Returns UTF-8 string. */
export function eciesDecrypt(privHex: string, ctHex: string): string {
  const pt = ecDecrypt(privHex.replace(/^0x/, ""), fromHex(ctHex));
  return dec.decode(pt);
}

/** Encrypt one body with a random AES-GCM key, then ECIES-wrap that key per recipient. */
export async function hybridEncrypt(
  plaintext: string,
  recipientPubHexes: string[],
): Promise<{ body: `0x${string}`; wrapped: `0x${string}`[] }> {
  const aesKey = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", aesKey, "AES-GCM", false, ["encrypt"]);
  const ctBuf = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plaintext)),
  );
  // body = iv (12) || ciphertext
  const body = new Uint8Array(iv.length + ctBuf.length);
  body.set(iv, 0);
  body.set(ctBuf, iv.length);
  const wrapped = recipientPubHexes.map((p) => toHex(ecEncrypt(p.replace(/^0x/, ""), aesKey)));
  return { body: toHex(body), wrapped };
}

/** Reverse hybridEncrypt for one recipient. */
export async function hybridDecrypt(privHex: string, bodyHex: string, wrappedHex: string): Promise<string> {
  const aesKey = ecDecrypt(privHex.replace(/^0x/, ""), fromHex(wrappedHex));
  const body = fromHex(bodyHex);
  const iv = body.slice(0, 12);
  const ct = body.slice(12);
  const key = await crypto.subtle.importKey("raw", new Uint8Array(aesKey), "AES-GCM", false, ["decrypt"]);
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct));
  return dec.decode(pt);
}
