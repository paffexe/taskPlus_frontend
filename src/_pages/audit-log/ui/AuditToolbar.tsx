"use client";

import { useQuery } from "@tanstack/react-query";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  auditActionLabels,
  auditEntityLabels,
  type AuditAction,
  type AuditEntity,
} from "@/entities/audit-log";
import { EmployeePicker, employeeQueries } from "@/entities/employee";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { DatePicker } from "@/shared/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { hasActiveAuditFilters, type AuditFilters } from "../model/audit-filters";

const ALL = "ALL";

type AuditToolbarProps = {
  filters: AuditFilters;
  onChange: (patch: Partial<AuditFilters>) => void;
  onReset: () => void;
};

export function AuditToolbar({ filters, onChange, onReset }: AuditToolbarProps) {
  const t = useTranslations();
  const entityLabels = auditEntityLabels(t);
  const actionLabels = auditActionLabels(t);
  // The picked person's name; someone who left isn't in the options, so they get a number.
  const employees = useQuery({ ...employeeQueries.options(), enabled: !!filters.actorId });
  const actor = filters.actorId
    ? (employees.data?.find((option) => option.id === filters.actorId) ?? {
        id: filters.actorId,
        fullName: t("auditEntry.employee", { id: String(filters.actorId) }),
      })
    : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <EmployeePicker
          value={actor}
          onChange={(picked) => onChange({ actorId: picked?.id ?? null })}
          noneLabel={t("auditLog.toolbar.allEmployees")}
          placeholder={t("auditLog.toolbar.allEmployees")}
          className="col-span-2 w-full min-w-0 sm:w-52"
        />

        <Select
          value={filters.entity ?? ALL}
          onValueChange={(value) =>
            onChange({ entity: value === ALL ? null : (value as AuditEntity), entityId: null })
          }
        >
          <SelectTrigger className="w-full sm:w-52" aria-label={t("auditLog.toolbar.object")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t("auditLog.toolbar.allObjects")}</SelectItem>
              {AUDIT_ENTITIES.map((entity) => (
                <SelectItem key={entity} value={entity}>
                  {entityLabels[entity]}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select
          value={filters.action ?? ALL}
          onValueChange={(value) =>
            onChange({ action: value === ALL ? null : (value as AuditAction) })
          }
        >
          <SelectTrigger className="w-full sm:w-48" aria-label={t("auditLog.toolbar.action")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t("auditLog.toolbar.allActions")}</SelectItem>
              {AUDIT_ACTIONS.map((action) => (
                <SelectItem key={action} value={action}>
                  {actionLabels[action]}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <DatePicker
          aria-label={t("auditLog.toolbar.fromLabel")}
          value={filters.from}
          // A start after the end would find nothing: drop the end.
          onChange={(from) =>
            onChange(from && filters.to && from > filters.to ? { from, to: "" } : { from })
          }
          placeholder={t("auditLog.toolbar.from")}
          clearable
          className="w-full sm:w-36"
        />
        <DatePicker
          aria-label={t("auditLog.toolbar.toLabel")}
          value={filters.to}
          onChange={(to) =>
            onChange(to && filters.from && to < filters.from ? { to, from: "" } : { to })
          }
          placeholder={t("auditLog.toolbar.to")}
          clearable
          className="w-full sm:w-36"
        />

        {hasActiveAuditFilters(filters) ? (
          <Button variant="ghost" className="justify-self-start" onClick={onReset}>
            <XIcon data-icon="inline-start" />
            {t("common.tozalash")}
          </Button>
        ) : null}
      </div>

      {filters.entity && filters.entityId ? (
        <div>
          <Badge variant="secondary" className="h-7 gap-1 pr-1 text-sm">
            {t("auditLog.toolbar.onlyObject", {
              object: `${entityLabels[filters.entity]} #${filters.entityId}`,
            })}
            <Button
              variant="ghost"
              size="icon-xs"
              className="rounded-full"
              aria-label={t("auditLog.toolbar.removeObjectFilter")}
              onClick={() => onChange({ entityId: null })}
            >
              <XIcon />
            </Button>
          </Badge>
        </div>
      ) : null}
    </div>
  );
}
