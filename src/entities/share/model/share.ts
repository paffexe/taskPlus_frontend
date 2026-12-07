import { formatMoney, type Currency } from "@/shared/lib/money";

/** Handoff §11: what the responsible manager gets out of an order's payments. */
export const SHARE_KINDS = ["NONE", "PERCENT", "FIXED"] as const;
export type ShareKind = (typeof SHARE_KINDS)[number];

/** A fixed amount: a part of it from each payment, or all of it from the first ones. */
export const FIXED_SHARE_MODES = ["PROPORTIONAL", "FIRST_PAYMENTS"] as const;
export type FixedShareMode = (typeof FIXED_SHARE_MODES)[number];

export type ShareSetting = {
  kind: ShareKind;
  /** PERCENT only: "12.5". */
  percent: string | null;
  /** FIXED only (these three): whole units as digits. */
  fixedAmount: string | null;
  currency: Currency | null;
  fixedMode: FixedShareMode | null;
};

export const shareKindLabels: Record<ShareKind, string> = {
  NONE: "Ulushsiz",
  PERCENT: "Foiz",
  FIXED: "Belgilangan summa",
};

export const fixedShareModeLabels: Record<FixedShareMode, string> = {
  PROPORTIONAL: "Har toʻlovdan oz-ozdan",
  FIRST_PAYMENTS: "Birinchi toʻlovdan toʻliq",
};

/** The share itself ("12.5%", "1 000 000 UZS") and how it is paid; `null` detail for no share. */
export function shareText(setting: ShareSetting): { main: string; detail: string | null } {
  if (setting.kind === "PERCENT") {
    return { main: `${setting.percent}%`, detail: "Har bir toʻlovdan" };
  }
  if (setting.kind === "FIXED" && setting.fixedAmount && setting.currency) {
    return {
      main: formatMoney(setting.fixedAmount, setting.currency),
      detail: fixedShareModeLabels[setting.fixedMode ?? "PROPORTIONAL"],
    };
  }
  return { main: shareKindLabels.NONE, detail: null };
}

/** The same in one line: "1 000 000 UZS, har toʻlovdan oz-ozdan". */
export function shareLine(setting: ShareSetting): string {
  const { main, detail } = shareText(setting);
  return detail ? `${main}, ${detail.charAt(0).toLowerCase()}${detail.slice(1)}` : main;
}
