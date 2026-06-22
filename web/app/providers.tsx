"use client";
import { WagmiProvider, createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ritual } from "@/lib/chain";
import type { ReactNode } from "react";

const config = createConfig({
  chains: [ritual],
  connectors: [injected()],
  transports: { [ritual.id]: http() },
  ssr: true,
});
const queryClient = new QueryClient();

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
