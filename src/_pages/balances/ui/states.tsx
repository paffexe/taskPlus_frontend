import { CircleAlert, ShieldX } from "lucide-react";
import { ApiError, NETWORK_ERROR_TEXT, SERVER_ERROR_TEXT } from "@/shared/api";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";

export function NoAccess() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
        <EmptyDescription>Balansni koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function LoadError({
  error,
  onRetry,
  busy,
}: {
  error: unknown;
  onRetry: () => void;
  busy: boolean;
}) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>Balansni yuklab boʻlmadi</AlertTitle>
      <AlertDescription>
        {error instanceof ApiError ? SERVER_ERROR_TEXT : NETWORK_ERROR_TEXT}
      </AlertDescription>
      <AlertAction>
        <Button size="sm" variant="outline" onClick={onRetry} disabled={busy}>
          Qayta urinish
        </Button>
      </AlertAction>
    </Alert>
  );
}

export function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
      {Array.from({ length: 5 }, (_, row) => (
        <Skeleton key={row} className="h-9 w-full" />
      ))}
    </div>
  );
}
