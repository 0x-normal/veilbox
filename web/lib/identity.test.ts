import { describe, it, expect } from "vitest";
import { deriveIdentityFromSignature } from "./identity";

describe("identity", () => {
  it("derives a deterministic keypair from a signature", () => {
    const sig = "0x" + "ab".repeat(65);
    const a = deriveIdentityFromSignature(sig);
    const b = deriveIdentityFromSignature(sig);
    expect(a.publicKeyHex).to.equal(b.publicKeyHex);
    expect(a.publicKeyHex.startsWith("0x")).to.equal(true);
    expect(a.privateKeyHex.length).to.equal(66); // 0x + 64
  });
});
