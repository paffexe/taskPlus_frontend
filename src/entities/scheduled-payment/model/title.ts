import {
  paymentStageLabels,
  type PaymentStage,
} from "@/entities/transaction/@x/scheduled-payment";

/** What a planned payment is called: "Birinchi toʻlov", "Yakuniy toʻlov". */
export function plannedTitle(item: { stage: PaymentStage }): string {
  return `${paymentStageLabels[item.stage]} toʻlov`;
}
