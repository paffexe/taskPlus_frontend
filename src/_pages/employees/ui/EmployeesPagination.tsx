import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";

type EmployeesPaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  isUpdating: boolean;
  onPageChange: (page: number) => void;
};

/** "21–40 / 57" with previous/next buttons; just the count when everything fits on one page. */
export function EmployeesPagination({
  page,
  pageSize,
  total,
  isUpdating,
  onPageChange,
}: EmployeesPaginationProps) {
  if (total === 0) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = Math.min((page - 1) * pageSize + 1, total);
  const to = Math.min(page * pageSize, total);

  return (
    <nav aria-label="Sahifalar" className="flex items-center justify-between gap-4">
      <p className="flex items-center gap-2 text-sm text-muted-foreground tabular-nums">
        {pages === 1 ? `Jami: ${total}` : from === to ? `${to} / ${total}` : `${from}–${to} / ${total}`}
        {isUpdating ? <Spinner /> : null}
      </p>
      {pages > 1 ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">
            {page} / {pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Oldingi sahifa"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Keyingi sahifa"
            disabled={page >= pages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
