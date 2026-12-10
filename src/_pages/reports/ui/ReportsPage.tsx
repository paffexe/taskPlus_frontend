import { PageHeader } from "@/shared/ui/page-header";
import { useTranslations } from "next-intl";

export function ReportsPage() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("common.hisobotlar")}
        description={t("reports.reportsPage.hisobotlarVaExcelPdf")}
      />
    </div>
  );
}
