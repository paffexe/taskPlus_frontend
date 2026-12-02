"use client";

import { useEffect, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { sessionQueries, shouldRetryQuery } from "@/shared/api";
import { onSessionEvent } from "@/shared/auth";
import { Toaster } from "@/shared/ui/sonner";
import { TooltipProvider } from "@/shared/ui/tooltip";

let browserQueryClient: QueryClient | undefined;

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: shouldRetryQuery },
    },
  });
}

/** Keep server renders isolated; reuse one client in the browser. */
function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

/** Applies API-client session signals to the cached session (see shared/auth/session-events). */
function SessionEvents({ queryClient }: { queryClient: QueryClient }) {
  useEffect(
    () =>
      onSessionEvent((event) => {
        const { queryKey } = sessionQueries.current();
        if (event === "expired") {
          // Drop every cached response that belonged to the signed-out user.
          queryClient.removeQueries();
          queryClient.setQueryData(queryKey, null);
        } else {
          void queryClient.invalidateQueries({ queryKey });
        }
      }),
    [queryClient],
  );
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <SessionEvents queryClient={queryClient} />
        <TooltipProvider>
          {children}
          <Toaster richColors position="top-right" />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
