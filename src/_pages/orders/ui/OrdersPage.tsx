import { PageHeader } from "@/shared/ui/page-header";

export function OrdersPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Buyurtmalar"
        description="Buyurtmalar (modullar): jadval va kanban koʻrinishi, filtrlar."
      />
    </div>
  );
}
