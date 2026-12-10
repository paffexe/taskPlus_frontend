"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon, XIcon } from "lucide-react";
import { rolesQueries } from "@/shared/api";
import { getRoleLabel } from "@/shared/auth";
import { Button } from "@/shared/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  hasActiveFilters,
  type ArchivedFilter,
  type EmployeeFilters,
} from "../model/employee-filters";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 300;
/** Radix Select items cannot have an empty value. */
const ANY = "any";

type EmployeesToolbarProps = {
  filters: EmployeeFilters;
  /** The role filter needs GET /roles (`roles.read`). */
  canFilterByRole: boolean;
  onChange: (patch: Partial<EmployeeFilters>) => void;
  onReset: () => void;
  /** Page buttons ("Yangi xodim"), at the end of the row. */
  actions?: ReactNode;
};

export function EmployeesToolbar({
  filters,
  canFilterByRole,
  onChange,
  onReset,
  actions,
}: EmployeesToolbarProps) {
  const t = useTranslations();
  const roles = useQuery({ ...rolesQueries.list(), enabled: canFilterByRole });

  // The search box updates the URL after a short pause, not on every key press.
  const [searchText, setSearchText] = useState(filters.search);
  const [urlSearch, setUrlSearch] = useState(filters.search);
  if (filters.search !== urlSearch) {
    // Changed from outside the box (back button, "clear filters") → show it in the box.
    setUrlSearch(filters.search);
    if (filters.search !== searchText.trim()) setSearchText(filters.search);
  }
  useEffect(() => {
    const search = searchText.trim();
    if (search === filters.search) return;
    const timer = setTimeout(() => onChange({ search }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, onChange]);

  return (
    // Filters wrap in their own box, so the page buttons stay at the top right of the first row.
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <InputGroup className="col-span-2 w-full sm:w-auto sm:min-w-40 sm:flex-1 sm:max-w-72">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            // The clear button below replaces the browser's own one.
            className="[&::-webkit-search-cancel-button]:appearance-none"
            placeholder={t("employees.employeesToolbar.ismTelefonYokiLogin")}
            aria-label={t("common.xodimlarniQidirish")}
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {searchText ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label={t("common.qidiruvniTozalash")}
                onClick={() => setSearchText("")}
              >
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>

        <Select
          value={filters.status ?? ANY}
          onValueChange={(value) =>
            onChange({
              status: value === "ACTIVE" || value === "INACTIVE" ? value : null,
            })
          }
        >
          <SelectTrigger className="w-full min-w-0 sm:w-36" aria-label={t("common.holat")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ANY}>{t("employees.employeesToolbar.barchaHolatlar")}</SelectItem>
              <SelectItem value="ACTIVE">{t("common.faol")}</SelectItem>
              <SelectItem value="INACTIVE">{t("common.nofaol")}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {canFilterByRole ? (
          <Select
            value={filters.roleId ? String(filters.roleId) : ANY}
            onValueChange={(value) =>
              onChange({ roleId: value === ANY ? null : Number(value) })
            }
            disabled={!roles.data}
          >
            <SelectTrigger className="w-full min-w-0 sm:w-40" aria-label={t("common.rol")}>
              <SelectValue placeholder={t("employees.employeesToolbar.barchaRollar")} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ANY}>{t("employees.employeesToolbar.barchaRollar")}</SelectItem>
                {roles.data?.map((role) => (
                  <SelectItem key={role.id} value={String(role.id)}>
                    {getRoleLabel(t, role.key, role.name)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ) : null}

        <Select
          value={filters.archived}
          onValueChange={(value) =>
            onChange({ archived: value as ArchivedFilter })
          }
        >
          <SelectTrigger className="w-full min-w-0 sm:w-40" aria-label={t("common.arxiv")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="false">{t("employees.employeesToolbar.joriyXodimlar")}</SelectItem>
              <SelectItem value="true">{t("common.arxivdagilar")}</SelectItem>
              <SelectItem value="all">{t("common.hammasi")}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {hasActiveFilters(filters) ? (
          <Button
            variant="ghost"
            className="justify-self-start"
            onClick={onReset}
          >
            <XIcon data-icon="inline-start" />
            {t("common.tozalash")}
          </Button>
        ) : null}
      </div>

      {actions ? (
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
