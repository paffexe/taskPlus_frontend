import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function rolesSettingsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings.metadata.rolesSettings") };
}

export async function loginsSettingsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings.metadata.loginsSettings") };
}

export async function projectStatusesSettingsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings.metadata.projectStatusesSettings") };
}

export async function serviceCategoriesSettingsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings.metadata.serviceCategoriesSettings") };
}

export async function orderPartsSettingsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings.metadata.orderPartsSettings") };
}

export async function sharesSettingsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings.metadata.sharesSettings") };
}
