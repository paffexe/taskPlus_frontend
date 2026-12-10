import {
  paymentStageLabels,
  type PaymentStage,
} from "@/entities/transaction/@x/scheduled-payment";
import type { Translator } from "@/shared/i18n";

/** What a planned payment is called: "Birinchi toʻlov", "Yakuniy toʻlov". */
export function plannedTitle(t: Translator, item: { stage: PaymentStage }): string {
  return t("scheduledPayment.title.tolov", { value: paymentStageLabels(t)[item.stage] });
}
