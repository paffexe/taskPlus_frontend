import { PageHeader } from "@/shared/ui/page-header";

export function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sozlamalar"
        description="Rollar, ulush qoidalari, valyuta va eslatma vaqtlari."
      />
    </div>
  );
}
