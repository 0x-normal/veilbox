import hre from "hardhat";
import { defineChain } from "viem";

// hardhat-viem only knows viem's built-in chains, so define Ritual and pass it
// explicitly to the client getters (chain id 1979 is not in viem/chains).
const ritual = defineChain({
  id: 1979,
  name: "Ritual Testnet",
  nativeCurrency: { name: "Ritual", symbol: "RITUAL", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.ritualfoundation.org"] } },
  blockExplorers: { default: { name: "Ritual Explorer", url: "https://explorer.ritualfoundation.org" } },
});

async function main() {
  const publicClient = await hre.viem.getPublicClient({ chain: ritual });
  const [wallet] = await hre.viem.getWalletClients({ chain: ritual });
  const client = { public: publicClient, wallet };

  const reg = await hre.viem.deployContract("KeyRegistry", [], { client });
  const store = await hre.viem.deployContract("MessageStore", [], { client });
  const bc = await hre.viem.deployContract("BroadcastStore", [], { client });

  console.log("KeyRegistry:", reg.address);
  console.log("MessageStore:", store.address);
  console.log("BroadcastStore:", bc.address);
}
main().catch((e) => { console.error(e); process.exit(1); });
