import { expect } from "chai";
import hre from "hardhat";
import { getAddress, toHex } from "viem";

describe("KeyRegistry", () => {
  it("stores and returns a caller's public key", async () => {
    const reg = await hre.viem.deployContract("KeyRegistry");
    const [wallet] = await hre.viem.getWalletClients();
    const key = toHex(new Uint8Array([1, 2, 3, 4]));
    await reg.write.register([key], { account: wallet.account });
    const stored = await reg.read.getKey([getAddress(wallet.account.address)]);
    expect(stored).to.equal(key);
  });

  it("reverts on empty key", async () => {
    const reg = await hre.viem.deployContract("KeyRegistry");
    await expect(reg.write.register(["0x"])).to.be.rejected;
  });
});
