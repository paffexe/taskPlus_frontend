import Link from "next/link";
import { orderRoute } from "@/shared/config";
import { formatMoney, type Currency } from "@/shared/lib/money";
import {
  shareBasis,
  type PaymentSplit as PaymentSplitData,
  type ShareRow,
} from "../model/transaction";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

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
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      {split.shares.map((row) => (
        <div key={row.recipient} className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 text-muted-foreground">{rowName(t, row, currency)}</span>
          <span className="whitespace-nowrap tabular-nums">{formatMoney(row.amount, currency)}</span>
        </div>
      ))}
      {split.shareNote === "NO_SHARE" ? (
        <p className="text-muted-foreground">{t("transaction.paymentSplit.menejergaBuBuyurtmadanUlush")}</p>
      ) : split.shareNote === "FIXED_PAID" ? (
        <p className="text-muted-foreground">{t("transaction.paymentSplit.menejerningBelgilanganSummasiToliq")}</p>
      ) : split.shareNote === "CURRENCY_MISMATCH" ? (
        <p className="text-warning">
          {t.rich("transaction.paymentSplit.otherCurrency", {
            link: (chunks) =>
              orderId ? (
                <Link href={orderRoute(orderId)} className="underline underline-offset-4">
                  {chunks}
                </Link>
              ) : (
                chunks
              ),
          })}
        </p>
      ) : null}
    </div>
  );
}

function rowName(t: Translator, row: ShareRow, currency: Currency): string {
  if (row.recipient === "COMPANY") return t("transaction.paymentSplit.kompaniya");
  const basis = shareBasis(t, row, currency);
  const name = row.user?.fullName ?? t("transaction.paymentSplit.menejer");
  return basis ? `${name}, ${basis}` : name;
}
