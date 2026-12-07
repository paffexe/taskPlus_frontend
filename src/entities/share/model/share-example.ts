import type { FixedShareMode } from "./share";

/** What the client pays and what the manager gets of it, as digits. */
export type ExamplePayment = { paid: string; share: string };

const least = (...values: bigint[]) => values.reduce((a, b) => (b < a ? b : a));

/**
 * A fixed share of an order paid in two payments (40% and the rest), worked out the way the
 * backend does (handoff §11): never more than the payment, rounded down, and the payment that
 * completes the order pays what is left of the share.
 */
export function fixedShareExample(
  total: string,
  fixedAmount: string,
  mode: FixedShareMode,
): ExamplePayment[] {
  const order = BigInt(total);
  const fixed = BigInt(fixedAmount);
  const first = (order * BigInt(4)) / BigInt(10);
  const second = order - first;
  const firstShare =
    mode === "FIRST_PAYMENTS" ? least(fixed, first) : least((fixed * first) / order, first);
  const secondShare = least(fixed - firstShare, second);
  return [
    { paid: String(first), share: String(firstShare) },
    { paid: String(second), share: String(secondShare) },
  ];
}

/** `percent` ("12.5") of a payment, rounded down. */
export function percentShareExample(payment: string, percent: string): string {
  const [whole, fraction = ""] = percent.split(".");
  const hundredths = BigInt(whole + fraction.padEnd(2, "0").slice(0, 2));
  return String((BigInt(payment) * hundredths) / BigInt(10000));
}
