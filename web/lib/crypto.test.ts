import { describe, it, expect } from "vitest";
import { PrivateKey } from "eciesjs";
import { eciesEncrypt, eciesDecrypt, hybridEncrypt, hybridDecrypt } from "./crypto";

describe("crypto engine", () => {
  it("ECIES round-trips a message to a public key", () => {
    const sk = new PrivateKey();
    const pubHex = sk.publicKey.toHex();
    const ct = eciesEncrypt(pubHex, "hello veilbox");
    const pt = eciesDecrypt(sk.toHex(), ct);
    expect(pt).to.equal("hello veilbox");
  });

  it("hybrid encrypt wraps one body for many recipients", async () => {
    const a = new PrivateKey();
    const b = new PrivateKey();
    const { body, wrapped } = await hybridEncrypt("alpha leak", [a.publicKey.toHex(), b.publicKey.toHex()]);
    const ptA = await hybridDecrypt(a.toHex(), body, wrapped[0]);
    const ptB = await hybridDecrypt(b.toHex(), body, wrapped[1]);
    expect(ptA).to.equal("alpha leak");
    expect(ptB).to.equal("alpha leak");
  });
});
