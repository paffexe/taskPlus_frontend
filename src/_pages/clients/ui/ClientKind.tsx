import Link from "next/link";
import { useTranslations } from "next-intl";
import { clientRoute } from "@/shared/config";

/** "Bosh kompaniya", or "<company> filiali" with a link to the company. */
export function ClientKind({ parent }: { parent: { id: number; name: string } | null }) {
  const t = useTranslations();
  if (!parent) return <>{t("common.boshKompaniya")}</>;
  return (
    <>
      {t.rich("clients.kind.branchOf", {
        name: parent.name,
        link: (chunks) => (
          <Link href={clientRoute(parent.id)} className="text-foreground underline-offset-4 hover:underline">
            {chunks}
          </Link>
        ),
      })}
    </>
  );
}
