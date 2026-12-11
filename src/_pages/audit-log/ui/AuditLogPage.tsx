import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/shared/ui/page-header";
import { AuditLogList, AuditLogSkeleton } from "./AuditLogList";

/** Audit jurnali: every change in TaskPlus (handoff §15). Head and super admin by default. */
export function AuditLogPage() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("common.auditJurnali")}
        description={t("auditLog.auditLogPage.tizimdagiBarchaAmallarKim")}
      />
      {/* The list reads its filters from the URL (useSearchParams), which needs a boundary. */}
      <Suspense fallback={<AuditLogSkeleton />}>
        <AuditLogList />
      </Suspense>
    </div>
  );
}
