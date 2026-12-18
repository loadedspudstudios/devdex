"use client";
import { createContext, useContext, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/misc";
import { ApiClientError } from "@/lib/api-client";
import { playSound } from "@/lib/platform";

type SoundFn = (name: "click" | "chime") => void;
const SoundContext = createContext<{ play: SoundFn; setEnabled: (v: boolean) => void }>({
  play: () => {},
  setEnabled: () => {},
});

export function useSound(): SoundFn {
  return useContext(SoundContext).play;
}
export function useSoundToggle() {
  return useContext(SoundContext).setEnabled;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (count, err) => !(err instanceof ApiClientError && err.status < 500) && count < 2,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  const [soundOn, setSoundOn] = useState(false);
  const play: SoundFn = (name) => {
    if (soundOn) playSound(name);
  };
  return (
    <QueryClientProvider client={client}>
      <SoundContext.Provider value={{ play, setEnabled: setSoundOn }}>
        <TooltipProvider>
          {children}
          <Toaster position="bottom-right" richColors closeButton />
        </TooltipProvider>
      </SoundContext.Provider>
    </QueryClientProvider>
  );
}
