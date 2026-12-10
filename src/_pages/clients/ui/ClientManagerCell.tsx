"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { ListFilterIcon } from "lucide-react";
import { toast } from "sonner";
import { ManagerName, ManagerPicker, type ManagerOption, type ManagerRef } from "@/entities/manager";
import { projectQueries, reassignProjects } from "@/entities/project";
import { PROJECTS_QUERY_KEY } from "@/shared/api";
import { routes } from "@/shared/config";
import { setClientManager } from "../api/client-mutations";
import type { ClientListItem } from "../api/clients";
import { getManagerError } from "../model/client-error";
import { defaultClientFilters, serializeClientFilters } from "../model/client-filters";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

type ClientManagerCellProps = {
  client: ClientListItem;
  /** `clients.update`, and the client is not archived. */
  canChange: boolean;
  /** `projects.update`: may move the old manager's projects of this client too. */
  canMoveProjects: boolean;
};

/** Link to every client of this manager. */
function managerClientsHref(managerId: number) {
  return `${routes.clients}?${serializeClientFilters({ ...defaultClientFilters, managerId })}`;
}

/**
 * The client's manager in the table. Who may change it picks another one right here: it is
 * saved at once (no reason asked), and the toast offers to undo it or, when the old manager
 * still runs projects of this client, to move them too.
 */
export function ClientManagerCell({ client, canChange, canMoveProjects }: ClientManagerCellProps) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  // The pick being saved: shown in place of the current manager until the answer comes.
  const [saving, setSaving] = useState<ManagerOption | null | undefined>(undefined);

  if (!canChange) {
    return client.manager ? (
      // Above the row's stretched link: lists every company of this manager.
      <Link
        href={managerClientsHref(client.manager.id)}
        className="relative z-10 underline decoration-transparent underline-offset-4 hover:decoration-current"
      >
        <ManagerName manager={client.manager} />
      </Link>
    ) : (
      <span className="text-muted-foreground">—</span>
    );
  }

  const change = async (next: ManagerOption | null) => {
    const previous = client.manager;
    setSaving(next);
    // Asked together with the change: how many projects here the old manager still runs.
    const leftBehind =
      canMoveProjects && previous && next
        ? countProjects(queryClient, client.id, previous.id)
        : Promise.resolve(0);
    try {
      await setClientManager(queryClient, client.id, { managerId: next?.id ?? null });
      announce(t, queryClient, {
        client,
        previous,
        next,
        projects: await leftBehind,
      });
    } catch (failure) {
      toast.error(getManagerError(t, failure));
    } finally {
      setSaving(undefined);
    }
  };

  const shown = saving === undefined ? client.manager : saving;
  return (
    // Above the row's stretched link, so the clicks open the list.
    <div className="relative z-10">
      <ManagerPicker
        value={shown}
        onChange={(next) => void change(next)}
        noneLabel={t("common.menejersiz")}
        variant="inline"
        busy={saving !== undefined}
        footer={
          client.manager
            ? (close) => (
                <Link
                  href={managerClientsHref(client.manager!.id)}
                  onClick={close}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted"
                >
                  <ListFilterIcon className="size-4 shrink-0" />
                  <span className="truncate">{t("clients.clientManagerCell.ningBarchaMijozlari", { fullName: client.manager!.fullName })}</span>
                </Link>
              )
            : undefined
        }
      />
    </div>
  );
}

/** Active projects of this very client run by `managerId`; 0 when it can't be told. */
async function countProjects(
  queryClient: QueryClient,
  clientId: number,
  managerId: number,
): Promise<number> {
  try {
    const page = await queryClient.fetchQuery(
      projectQueries.list({
        clientId,
        managerId,
        archived: "false",
        sort: "id",
        order: "asc",
        page: 1,
        pageSize: 1,
      }),
    );
    return page.total;
  } catch {
    return 0;
  }
}

/** The toast after a change from the table: undo, and moving the old manager's projects. */
function announce(t: Translator, 
  queryClient: QueryClient,
  {
    client,
    previous,
    next,
    projects,
  }: {
    client: ClientListItem;
    previous: ManagerRef | null;
    next: ManagerOption | null;
    projects: number;
  },
) {
  const title = !previous
    ? t("clients.clientManagerCell.menejerTayinlandi")
    : next
      ? t("clients.clientManagerCell.menejerAlmashtirildi")
      : t("clients.clientManagerCell.menejerOlibTashlandi");

  // One who left can't be picked again, so there is nothing to undo to.
  const undo =
    !previous || previous.active
      ? {
          label: t("clients.clientManagerCell.qaytarish"),
          onClick: () =>
            void setClientManager(queryClient, client.id, { managerId: previous?.id ?? null })
              .then(() => toast.success(t("clients.clientManagerCell.amalBekorQilindi")))
              .catch((failure) =>
                toast.error(getManagerError(t, failure)),
              ),
        }
      : undefined;

  if (previous && next && projects > 0) {
    const move = async () => {
      try {
        const result = await reassignProjects({
          fromManagerId: previous.id,
          toManagerId: next.id,
          clientId: client.id,
        });
        toast.success(t("common.projectsMoved", { moved: result.moved }));
      } catch (failure) {
        toast.error(getManagerError(t, failure));
      } finally {
        void queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY });
      }
    };
    // One button only: a second one squeezes the text. Undoing is one more pick in the cell.
    toast.success(title, {
      duration: 15_000,
      action: { label: t("clients.clientManagerCell.loyihalarniOtkazish"), onClick: () => void move() },
    });
    return;
  }

  // Longer than the default, so "Qaytarish" can still be reached after a misclick.
  toast.success(title, { action: undo, duration: 8_000 });
}
