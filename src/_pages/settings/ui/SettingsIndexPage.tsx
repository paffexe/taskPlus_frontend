"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldX } from "lucide-react";
import { useSession } from "@/shared/api";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { firstSettingsSection } from "../config/sections";

/** /settings has no content of its own: open the first settings page the user may see. */
export function SettingsIndexPage() {
  const router = useRouter();
  const { user } = useSession();
  const first = user ? firstSettingsSection(user.permissions) : null;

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
        <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
        <EmptyDescription>Sozlamalarni koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
