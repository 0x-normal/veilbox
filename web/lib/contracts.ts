import {
  createPublicClient,
  http,
  getContract,
  type WalletClient,
  type Transport,
  type Chain,
  type Account,
} from "viem";
import { ritual, ADDRESSES } from "./chain";
import { keyRegistryAbi, messageStoreAbi, broadcastStoreAbi } from "./abis";

export const publicClient = createPublicClient({ chain: ritual, transport: http() });

/** A wallet client with a bound account + chain — what wagmi's useWalletClient returns. */
export type ConnectedWallet = WalletClient<Transport, Chain, Account>;

export function registry(wallet?: ConnectedWallet) {
  return getContract({ address: ADDRESSES.keyRegistry, abi: keyRegistryAbi, client: { public: publicClient, wallet: wallet as ConnectedWallet } });
}
export function messages(wallet?: ConnectedWallet) {
  return getContract({ address: ADDRESSES.messageStore, abi: messageStoreAbi, client: { public: publicClient, wallet: wallet as ConnectedWallet } });
}
export function broadcasts(wallet?: ConnectedWallet) {
  return getContract({ address: ADDRESSES.broadcastStore, abi: broadcastStoreAbi, client: { public: publicClient, wallet: wallet as ConnectedWallet } });
}
