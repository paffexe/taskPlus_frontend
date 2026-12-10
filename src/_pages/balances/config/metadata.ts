import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("balances.metadata.title") };
}

export async function employeeBalanceMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("balances.metadata.employeeBalance") };
}
