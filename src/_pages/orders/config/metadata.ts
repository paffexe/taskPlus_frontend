import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function metadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("orders.metadata.title") };
}

export async function orderCardMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("orders.metadata.orderCard") };
}

export async function orderTeamMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("orders.metadata.orderTeam") };
}

export async function orderPaymentsMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("orders.metadata.orderPayments") };
}

export async function orderScheduleMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("orders.metadata.orderSchedule") };
}

export async function orderHistoryMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("orders.metadata.orderHistory") };
}

