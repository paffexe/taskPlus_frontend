import { PageHeader } from "@/shared/ui/page-header";
import { useTranslations } from "next-intl";

export function TasksPage() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("common.kunlikVazifalar")}
        description={t("tasks.tasksPage.xodimVaSanaBoyicha")}
      />
    </div>
  );
}
