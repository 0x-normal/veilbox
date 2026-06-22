export const keyRegistryAbi = [
  { type: "function", name: "register", stateMutability: "nonpayable", inputs: [{ name: "pubkey", type: "bytes" }], outputs: [] },
  { type: "function", name: "getKey", stateMutability: "view", inputs: [{ name: "who", type: "address" }], outputs: [{ type: "bytes" }] },
] as const;

export const messageStoreAbi = [
  { type: "function", name: "send", stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" }, { name: "mode", type: "uint8" },
      { name: "ciphertext", type: "bytes" }, { name: "unlockAt", type: "uint64" }, { name: "claimOnce", type: "bool" },
    ], outputs: [{ type: "uint256" }] },
  { type: "function", name: "get", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }],
    outputs: [{ components: [
      { name: "from", type: "address" }, { name: "to", type: "address" }, { name: "mode", type: "uint8" },
      { name: "ciphertext", type: "bytes" }, { name: "createdAt", type: "uint64" }, { name: "unlockAt", type: "uint64" },
      { name: "claimOnce", type: "bool" }, { name: "claimed", type: "bool" },
    ], type: "tuple" }] },
  { type: "function", name: "claim", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { type: "function", name: "inboxOf", stateMutability: "view", inputs: [{ name: "who", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { type: "function", name: "sentBy", stateMutability: "view", inputs: [{ name: "who", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { type: "event", name: "Sent", inputs: [
    { name: "id", type: "uint256", indexed: true },
    { name: "to", type: "address", indexed: true },
    { name: "mode", type: "uint8", indexed: false },
  ] },
] as const;

export const broadcastStoreAbi = [
  { type: "function", name: "subscribe", stateMutability: "nonpayable", inputs: [{ name: "author", type: "address" }], outputs: [] },
  { type: "function", name: "subscribersOf", stateMutability: "view", inputs: [{ name: "author", type: "address" }], outputs: [{ type: "address[]" }] },
  { type: "function", name: "publish", stateMutability: "nonpayable",
    inputs: [{ name: "body", type: "bytes" }, { name: "subs", type: "address[]" }, { name: "wrapped", type: "bytes[]" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "getBroadcast", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }],
    outputs: [{ components: [{ name: "author", type: "address" }, { name: "body", type: "bytes" }, { name: "createdAt", type: "uint64" }], type: "tuple" }] },
  { type: "function", name: "wrappedKeyFor", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "sub", type: "address" }], outputs: [{ type: "bytes" }] },
  { type: "function", name: "broadcastsByAuthor", stateMutability: "view", inputs: [{ name: "author", type: "address" }], outputs: [{ type: "uint256[]" }] },
] as const;
