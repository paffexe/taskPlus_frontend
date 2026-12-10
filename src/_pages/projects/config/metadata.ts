import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("projects.metadata.title") };
}

export async function projectCardMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("projects.metadata.projectCard") };
}

export async function projectOrdersMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("projects.metadata.projectOrders") };
}

export async function projectRequestsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("projects.metadata.projectRequests") };
}

export async function projectHistoryMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("projects.metadata.projectHistory") };
}
