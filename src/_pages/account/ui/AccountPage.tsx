import { PageHeader } from "@/shared/ui/page-header";
import { AccountContent } from "./AccountContent";
import { useTranslations } from "next-intl";

export function AccountPage() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("account.accountPage.meningHisobim")}
        description={t("account.accountPage.shaxsiyMalumotlaringizniKoringVa")}
      />
      <AccountContent />
    </div>
  );
}
