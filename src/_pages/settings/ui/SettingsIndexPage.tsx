"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldX } from "lucide-react";
import { useSession } from "@/shared/api";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { firstSettingsSection } from "../config/sections";
import { useTranslations } from "next-intl";

/** /settings has no content of its own: open the first settings page the user may see. */
export function SettingsIndexPage() {
  const t = useTranslations();
  const router = useRouter();
  const { user } = useSession();
  const first = user ? firstSettingsSection(t, user.permissions) : null;

  useEffect(() => {
    if (first) router.replace(first.href);
  }, [first, router]);

  if (!user || first) return null;
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
        <EmptyDescription>{t("settings.settingsIndexPage.sozlamalarniKorishUchunRuxsatingiz")}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
