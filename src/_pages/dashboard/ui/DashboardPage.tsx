import { PageHeader } from "@/shared/ui/page-header";
import { useTranslations } from "next-intl";

export function DashboardPage() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("dashboard.dashboardPage.boshqaruvPaneli")}
        description={t("dashboard.dashboardPage.bugungiTushumMijozlarSoni")}
      />
    </div>
  );
}
