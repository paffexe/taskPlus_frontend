import { PageHeader } from "@/shared/ui/page-header";

export function TasksPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kunlik vazifalar"
        description="Xodim va sana boʻyicha kunlik vazifalar."
      />
    </div>
  );
}
