import { MONEY_PATTERN, type Currency } from "@/shared/lib/money";
import type { FixedShareMode, ShareKind, ShareSetting } from "./share";
import type { Translator } from "@/shared/i18n";

/** `OWN`: the order has no share of its own, so the manager's usual one applies. */
export type ShareChoice = ShareKind | "OWN";

/** As typed; fields of the other kinds keep their values, so switching back loses nothing. */
export type ShareFormValues = {
  choice: ShareChoice;
  percent: string;
  fixedAmount: string;
  currency: Currency;
  fixedMode: FixedShareMode;
};

export type ShareFormErrors = { percent?: string; fixedAmount?: string };

/** PUT /shares/employees/:id body; an order's has no `currency` (it is the order's). */
export type ShareBody =
  | { kind: "NONE" }
  | { kind: "PERCENT"; percent: number }
  | { kind: "FIXED"; fixedAmount: string; fixedMode: FixedShareMode; currency?: Currency };

/** `null`: no share of its own (an order). */
export function toShareFormValues(setting: ShareSetting | null): ShareFormValues {
  return {
    choice: setting?.kind ?? "OWN",
    percent: setting?.percent ?? "",
    fixedAmount: setting?.fixedAmount ?? "",
    currency: setting?.currency ?? "UZS",
    fixedMode: setting?.fixedMode ?? "PROPORTIONAL",
  };
}

/** "12,5" → "12.5" when it is a percent the backend takes (0.01–100, at most 2 decimals). */
export function parsePercent(text: string): string | null {
  const value = text.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(value)) return null;
  const number = Number(value);
  return number >= 0.01 && number <= 100 ? value : null;
}

export function checkShareForm(t: Translator, values: ShareFormValues): ShareFormErrors {
  if (values.choice === "PERCENT" && !parsePercent(values.percent)) {
    return { percent: values.percent.trim() ? t("share.shareForm.foiz001Dan") : t("share.shareForm.foizniKiriting") };
  }
  if (values.choice === "FIXED" && !MONEY_PATTERN.test(values.fixedAmount)) {
    return { fixedAmount: t("share.shareForm.fixedAmount") };
  }
  return {};
}

/** For values that passed `checkShareForm`; only the chosen kind's fields are sent. */
export function toShareBody(
  values: ShareFormValues & { choice: ShareKind },
  { withCurrency }: { withCurrency: boolean },
): ShareBody {
  switch (values.choice) {
    case "NONE":
      return { kind: "NONE" };
    case "PERCENT":
      return { kind: "PERCENT", percent: Number(parsePercent(values.percent)) };
    case "FIXED":
      return {
        kind: "FIXED",
        fixedAmount: values.fixedAmount,
        fixedMode: values.fixedMode,
        ...(withCurrency ? { currency: values.currency } : {}),
      };
  }
}
