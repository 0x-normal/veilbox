import { expect } from "chai";
import hre from "hardhat";
import { getAddress, toHex } from "viem";

const DM = 0, DEADDROP = 1, TIPLINE = 2;

describe("MessageStore", () => {
  it("stores a DM and indexes it in the recipient inbox", async () => {
    const store = await hre.viem.deployContract("MessageStore");
    const [alice, bob] = await hre.viem.getWalletClients();
    const ct = toHex(new Uint8Array([9, 9, 9]));
    await store.write.send([getAddress(bob.account.address), DM, ct, 0n, false], { account: alice.account });
    const inbox = await store.read.inboxOf([getAddress(bob.account.address)]);
    expect(inbox.length).to.equal(1);
    const msg = await store.read.get([inbox[0]]);
    expect(msg.ciphertext).to.equal(ct);
    expect(getAddress(msg.from)).to.equal(getAddress(alice.account.address));
  });

  it("does not record sender for TIPLINE messages", async () => {
    const store = await hre.viem.deployContract("MessageStore");
    const [alice, bob] = await hre.viem.getWalletClients();
    await store.write.send([getAddress(bob.account.address), TIPLINE, toHex(new Uint8Array([1])), 0n, false], { account: alice.account });
    const inbox = await store.read.inboxOf([getAddress(bob.account.address)]);
    const msg = await store.read.get([inbox[0]]);
    expect(getAddress(msg.from)).to.equal("0x0000000000000000000000000000000000000000");
  });

  it("blocks get() on a time-locked dead-drop until unlockAt", async () => {
    const store = await hre.viem.deployContract("MessageStore");
    const [alice, bob] = await hre.viem.getWalletClients();
    const future = BigInt(Math.floor(Date.now() / 1000) + 3600);
    await store.write.send([getAddress(bob.account.address), DEADDROP, toHex(new Uint8Array([2])), future, true], { account: alice.account });
    const inbox = await store.read.inboxOf([getAddress(bob.account.address)]);
    await expect(store.read.get([inbox[0]])).to.be.rejected;
  });
});
