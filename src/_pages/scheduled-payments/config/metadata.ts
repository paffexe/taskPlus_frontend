import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("scheduledPayments.metadata.title") };
}

export async function plannedCardMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("scheduledPayments.metadata.plannedCard") };
}

export async function plannedHistoryMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("scheduledPayments.metadata.plannedHistory") };
}
