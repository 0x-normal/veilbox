import { expect } from "chai";
import hre from "hardhat";
import { getAddress, toHex } from "viem";

describe("BroadcastStore", () => {
  it("tracks subscribers and stores per-subscriber wrapped keys", async () => {
    const bc = await hre.viem.deployContract("BroadcastStore");
    const [author, sub] = await hre.viem.getWalletClients();
    await bc.write.subscribe([getAddress(author.account.address)], { account: sub.account });
    const subs = await bc.read.subscribersOf([getAddress(author.account.address)]);
    expect(subs.map((s) => getAddress(s))).to.deep.equal([getAddress(sub.account.address)]);

    const body = toHex(new Uint8Array([5, 5, 5]));
    const wrapped = toHex(new Uint8Array([7, 7]));
    await bc.write.publish([body, [getAddress(sub.account.address)], [wrapped]], { account: author.account });
    const ids = await bc.read.broadcastsByAuthor([getAddress(author.account.address)]);
    expect(ids.length).to.equal(1);
    expect(await bc.read.wrappedKeyFor([ids[0], getAddress(sub.account.address)])).to.equal(wrapped);
    expect((await bc.read.getBroadcast([ids[0]])).body).to.equal(body);
  });
});
