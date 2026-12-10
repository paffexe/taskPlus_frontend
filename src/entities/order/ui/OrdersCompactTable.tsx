import Link from "next/link";
import { orderRoute } from "@/shared/config";
import { formatMoney } from "@/shared/lib/money";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { OrderListItem } from "../api/orders";
import { workTypeLabels } from "../model/status";
import { OrderDeadline } from "./OrderDeadline";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { OrderTeamAvatars } from "./OrderTeamAvatars";
import { useTranslations } from "next-intl";

/**
 * A short list of orders where their project or client is already known (a project's
 * "Buyurtmalar" tab): name, status, team, deadline and — when it came — the amount.
 */
export function OrdersCompactTable({ orders }: { orders: readonly OrderListItem[] }) {
  const t = useTranslations();
  const withAmounts = orders.some((order) => order.agreedAmount !== undefined);
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-0">{t("common.id")}</TableHead>
            <TableHead>{t("common.buyurtma")}</TableHead>
            <TableHead>{t("common.holat")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("common.jamoa")}</TableHead>
            {withAmounts ? (
              <TableHead className="hidden text-right lg:table-cell">{t("common.summa")}</TableHead>
            ) : null}
            <TableHead>{t("common.muddat")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id} className="relative cursor-pointer">
              <TableCell className="text-muted-foreground tabular-nums">{order.id}</TableCell>
              <TableCell className="whitespace-normal">
                <div className="flex min-w-0 flex-col">
                  <Link
                    href={orderRoute(order.id)}
                    className="font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
                  >
                    {order.moduleName}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {workTypeLabels(t)[order.workType]}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <OrderStatusBadge status={order.status} />
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <OrderTeamAvatars team={order.team} />
              </TableCell>
              {withAmounts ? (
                <TableCell className="hidden text-right tabular-nums lg:table-cell">
                  {order.agreedAmount && order.currency
                    ? formatMoney(order.agreedAmount, order.currency)
                    : null}
                </TableCell>
              ) : null}
              <TableCell>
                <OrderDeadline order={order} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
