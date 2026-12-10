import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("transactions.metadata.title") };
}

export async function approvalMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("transactions.metadata.approval") };
}

export async function transactionCardMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("transactions.metadata.transactionCard") };
}
