import { PageHeader } from "@/shared/ui/page-header";
import { AccountContent } from "./AccountContent";

export function AccountPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Mening hisobim"
        description="Shaxsiy maʼlumotlaringizni koʻring va yangilang."
      />
      <AccountContent />
    </div>
  );
}
