import { CircleAlert, ShieldX } from "lucide-react";
import { ApiError, ERROR_KEYS } from "@/shared/api";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";
import { useTranslations } from "next-intl";

export function NoAccess() {
  const t = useTranslations();
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
        <EmptyDescription>{t("balances.noAccess.balansniKorishUchunRuxsatingiz")}</EmptyDescription>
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
  const t = useTranslations();
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{t("balances.loadError.balansniYuklabBolmadi")}</AlertTitle>
      <AlertDescription>
        {error instanceof ApiError ? t(ERROR_KEYS.server) : t(ERROR_KEYS.network)}
      </AlertDescription>
      <AlertAction>
        <Button size="sm" variant="outline" onClick={onRetry} disabled={busy}>
          {t("common.qaytaUrinish")}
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
