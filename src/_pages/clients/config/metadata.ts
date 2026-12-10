import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("clients.metadata.title") };
}

export async function clientCardMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("clients.metadata.clientCard") };
}

export async function contactsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("clients.metadata.contacts") };
}
