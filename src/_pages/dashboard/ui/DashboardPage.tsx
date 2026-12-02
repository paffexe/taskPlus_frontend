import { PageHeader } from "@/shared/ui/page-header";

export function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Boshqaruv paneli"
        description="Bugungi tushum, mijozlar soni, bajarilgan vazifalar va faol buyurtmalar."
      />
    </div>
  );
}
