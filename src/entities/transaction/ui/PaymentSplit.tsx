import Link from "next/link";
import { orderRoute } from "@/shared/config";
import { formatMoney, type Currency } from "@/shared/lib/money";
import {
  shareBasis,
  type PaymentSplit as PaymentSplitData,
  type ShareRow,
} from "../model/transaction";

/** True when there is anything to show: the user may see none of the rows. */
export function hasSplit({ shares, shareNote }: PaymentSplitData): boolean {
  return shares.length > 0 || shareNote !== null;
}

/** Who gets what of a payment, and why the manager gets nothing. */
export function PaymentSplit({
  split,
  currency,
  orderId,
}: {
  split: PaymentSplitData;
  currency: Currency;
  /** For a link to the order when its share must be set first. */
  orderId: number | null;
}) {
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      {split.shares.map((row) => (
        <div key={row.recipient} className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 text-muted-foreground">{rowName(row, currency)}</span>
          <span className="whitespace-nowrap tabular-nums">{formatMoney(row.amount, currency)}</span>
        </div>
      ))}
      {split.shareNote === "NO_SHARE" ? (
        <p className="text-muted-foreground">Menejerga bu buyurtmadan ulush berilmaydi.</p>
      ) : split.shareNote === "FIXED_PAID" ? (
        <p className="text-muted-foreground">Menejerning belgilangan summasi toʻliq berilgan.</p>
      ) : split.shareNote === "CURRENCY_MISMATCH" ? (
        <p className="text-warning">
          Menejer ulushi boshqa valyutada. Tasdiqlashdan oldin{" "}
          {orderId ? (
            <Link href={orderRoute(orderId)} className="underline underline-offset-4">
              buyurtmaning ulushini
            </Link>
          ) : (
            "buyurtmaning ulushini"
          )}{" "}
          belgilang.
        </p>
      ) : null}
    </div>
  );
}

function rowName(row: ShareRow, currency: Currency): string {
  if (row.recipient === "COMPANY") return "Kompaniya";
  const basis = shareBasis(row, currency);
  const name = row.user?.fullName ?? "Menejer";
  return basis ? `${name}, ${basis}` : name;
}
