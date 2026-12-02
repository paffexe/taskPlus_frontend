import { PageHeader } from "@/shared/ui/page-header";

export function ReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Hisobotlar"
        description="Hisobotlar va Excel / PDF eksport."
      />
    </div>
  );
}
