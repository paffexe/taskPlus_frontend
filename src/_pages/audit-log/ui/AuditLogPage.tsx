import { PageHeader } from "@/shared/ui/page-header";
import { useTranslations } from "next-intl";

export function AuditLogPage() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("common.auditJurnali")}
        description={t("auditLog.auditLogPage.tizimdagiBarchaAmallarKim")}
      />
    </div>
  );
}
