"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { useSession } from "@/shared/api";
import { RefreshFailedError } from "@/shared/auth";
import { loginUrl } from "@/shared/config";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";

/** Renders the panel only for a signed-in user; otherwise sends them to the login page. */
export function SessionGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, error, refetch, isRefetching } = useSession();

  useEffect(() => {
    // Come back to this page after signing in again (e.g. when the session expired).
    if (status === "unauthenticated") {
      router.replace(loginUrl(window.location.pathname + window.location.search));
    }
  }, [status, router]);

  if (status === "authenticated") return children;

  if (status === "error") {
    const forbidden = error instanceof RefreshFailedError && error.status === 403;
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <Alert variant="destructive" className="max-w-md">
          <CircleAlert />
          <AlertTitle>Server bilan bogʻlanib boʻlmadi</AlertTitle>
          <AlertDescription>
            {forbidden
              ? "Server bu manzildan kelgan soʻrovlarni qabul qilmayapti. Administratorga murojaat qiling."
              : "Internet aloqasini tekshiring va qayta urinib koʻring."}
          </AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isRefetching}>
              Qayta urinish
            </Button>
          </AlertAction>
        </Alert>
      </main>
    );
  }

  return (
    <main className="flex min-h-svh items-center justify-center">
      <Spinner />
    </main>
  );
}
