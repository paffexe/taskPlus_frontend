import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("changeRequests.metadata.title") };
}

export async function requestCardMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("changeRequests.metadata.requestCard") };
}

export async function requestHistoryMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("changeRequests.metadata.requestHistory") };
}
