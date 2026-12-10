import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("employees.metadata.title") };
}

export async function employeeCardMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("employees.metadata.employeeCard") };
}
