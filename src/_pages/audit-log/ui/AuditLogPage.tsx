import { PageHeader } from "@/shared/ui/page-header";

export function AuditLogPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Audit jurnali"
        description="Tizimdagi barcha amallar: kim, qachon, nima oʻzgardi."
      />
    </div>
  );
}
