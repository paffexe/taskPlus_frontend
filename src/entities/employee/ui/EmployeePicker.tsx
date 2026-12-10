"use client";

import { useState, type Ref } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, ChevronsUpDownIcon, SearchIcon, UserRoundIcon, UsersIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import {
  employeeQueries,
  type EmployeeOption,
  type PickedEmployee,
} from "../api/employee-options";
import { useTranslations } from "next-intl";


type EmployeePickerProps = {
  id?: string;
  value: PickedEmployee | null;
  onChange: (value: EmployeeOption | null) => void;
  /** Offer "no one" at the top, e.g. "Barcha xodimlar" in a filter. */
  noneLabel?: string;
  /** People who can't be picked (e.g. already on the team). */
  excludeIds?: readonly number[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** For the trigger button. */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/**
 * Picks any active employee from GET /users/employee-options (sellers, team members). The
 * list comes whole, so it is searched here.
 */
export function EmployeePicker({
  id,
  value,
  onChange,
  noneLabel,
  excludeIds,
  placeholder: placeholderProp,
  disabled,
  invalid,
  className,
  ref,
}: EmployeePickerProps) {
  const t = useTranslations();
  const placeholder = placeholderProp ?? t("employee.employeePicker.xodimniTanlang");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const employees = useQuery({ ...employeeQueries.options(), enabled: open });

  const needle = search.trim().toLocaleLowerCase("uz");
  const options = (employees.data ?? []).filter(
    (employee) =>
      !excludeIds?.includes(employee.id) &&
      (!needle || employee.fullName.toLocaleLowerCase("uz").includes(needle)),
  );

  const close = () => {
    setOpen(false);
    setSearch("");
  };
  const pick = (employee: EmployeeOption | null) => {
    close();
    if ((employee?.id ?? null) !== (value?.id ?? null)) onChange(employee);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          ref={ref}
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          className={cn(
            "w-full justify-between font-normal aria-invalid:border-destructive",
            className,
          )}
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? value.fullName : (noneLabel ?? placeholder)}
            {value?.active === false ? (
              <span className="text-muted-foreground"> {" "}{t("employee.employeePicker.ishdanKetgan")}</span>
            ) : null}
          </span>
          <ChevronsUpDownIcon className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-1.5">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            autoFocus
            placeholder={t("common.ismFamiliya")}
            aria-label={t("employee.employeePicker.xodimniQidirish")}
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {employees.isFetching ? (
            <InputGroupAddon align="inline-end">
              <Spinner />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div role="listbox" aria-label={t("common.xodimlar")} className="max-h-64 overflow-y-auto">
          {noneLabel && !needle ? (
            <Option selected={!value} onClick={() => pick(null)}>
              <UsersIcon className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate text-muted-foreground">{noneLabel}</span>
            </Option>
          ) : null}
          {employees.isError ? (
            <Message>{t("common.royxatniYuklabBolmadi")}</Message>
          ) : !employees.data ? (
            <Message>{t("common.yuklanmoqda")}</Message>
          ) : options.length === 0 ? (
            <Message>{needle ? t("employee.employeePicker.bundayXodimTopilmadi") : t("employee.employeePicker.tanlashMumkinBolganXodim")}</Message>
          ) : (
            options.map((employee) => (
              <Option
                key={employee.id}
                selected={employee.id === value?.id}
                onClick={() => pick(employee)}
              >
                <UserRoundIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate">{employee.fullName}</span>
              </Option>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Option({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
      onClick={onClick}
    >
      {children}
      {selected ? <CheckIcon className="size-4" /> : null}
    </button>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return <p className="px-2 py-6 text-center text-muted-foreground">{children}</p>;
}
