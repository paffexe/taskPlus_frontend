import { PageHeader } from "@/shared/ui/page-header";

export function TransactionsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tranzaksiyalar"
        description="Toʻlovlar, tasdiqlash, storno va toʻlov jadvali."
      />
    </div>
  );
}
