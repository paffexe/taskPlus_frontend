"use client";

import { useState, type ReactNode, type Ref } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  SearchIcon,
  UserRoundIcon,
  UserRoundPlusIcon,
  UserRoundXIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import { managerQueries, type ManagerOption } from "../api/managers";
import { ManagerName } from "./ManagerName";
import { useTranslations } from "next-intl";

/** The picked manager; `active: false` for one who left (still shown, can't be picked again). */
export type PickedManager = { id: number; fullName: string; active?: boolean };

type ManagerPickerProps = {
  id?: string;
  value: PickedManager | null;
  onChange: (value: ManagerOption | null) => void;
  /** Offer "Menejersiz" (clients may have none; projects always have one). */
  noneLabel?: string;
  /** People who can't be picked here (e.g. the current manager when changing it). */
  excludeId?: number;
  placeholder?: string;
  /**
   * `field`: a form input. `inline`: the name itself, as text in a table cell; it opens the
   * list when clicked (`placeholder` is shown when there is no manager).
   */
  variant?: "field" | "inline";
  /** Saving the pick: a spinner in the trigger (inline). */
  busy?: boolean;
  /** Under the list, e.g. a link; `close` closes the list. */
  footer?: (close: () => void) => ReactNode;
  disabled?: boolean;
  invalid?: boolean;
  /** For the trigger button. */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/**
 * Picks a responsible manager from GET /users/manager-options: active employees with the
 * manager or head role. The list is short and comes whole, so it is searched here.
 */
export function ManagerPicker({
  id,
  value,
  onChange,
  noneLabel,
  excludeId,
  placeholder,
  variant = "field",
  busy,
  footer,
  disabled,
  invalid,
  className,
  ref,
}: ManagerPickerProps) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // Loaded when the list opens: the picked value already carries the name.
  const managers = useQuery({ ...managerQueries.options(), enabled: open });

  const needle = search.trim().toLocaleLowerCase("uz");
  const options = (managers.data ?? []).filter(
    (manager) =>
      manager.id !== excludeId &&
      (!needle || manager.fullName.toLocaleLowerCase("uz").includes(needle)),
  );
  const left = value?.active === false;

  const close = () => {
    setOpen(false);
    setSearch("");
  };
  const pick = (manager: ManagerOption | null) => {
    close();
    if ((manager?.id ?? null) !== (value?.id ?? null)) onChange(manager);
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
        {variant === "inline" ? (
          <Button
            ref={ref}
            id={id}
            type="button"
            variant="ghost"
            size="sm"
            aria-label={value ? t("manager.managerPicker.menejerAlmashtirish", { fullName: value.fullName }) : t("manager.managerPicker.menejerTayinlash")}
            aria-expanded={open}
            disabled={disabled || busy}
            className={cn(
              "group/manager -mx-2 h-auto min-h-7 max-w-full justify-start py-1 text-left text-sm font-normal whitespace-normal",
              className,
            )}
          >
            {value ? (
              <ManagerName manager={{ ...value, active: value.active ?? true }} />
            ) : (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <UserRoundPlusIcon />
                {placeholder ?? t("manager.managerPicker.tayinlash")}
              </span>
            )}
            {busy ? (
              <Spinner />
            ) : (
              <ChevronDownIcon className="text-muted-foreground opacity-0 transition-opacity group-hover/manager:opacity-100 group-focus-visible/manager:opacity-100 group-aria-expanded/manager:opacity-100" />
            )}
          </Button>
        ) : (
          <Button
            ref={ref}
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            className={cn("w-full justify-between font-normal aria-invalid:border-destructive", className)}
          >
            <span className={cn("truncate", !value && "text-muted-foreground")}>
              {value ? value.fullName : (noneLabel ?? placeholder ?? t("manager.managerPicker.menejerniTanlang"))}
              {left ? <span className="text-muted-foreground"> {" "}{t("manager.managerPicker.ishdanKetgan")}</span> : null}
            </span>
            <ChevronsUpDownIcon className="text-muted-foreground" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn(
          "w-(--radix-popover-trigger-width) p-1.5",
          variant === "inline" ? "min-w-72" : "min-w-64",
        )}
      >
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            autoFocus
            placeholder={t("common.ismFamiliya")}
            aria-label={t("manager.managerPicker.menejerniQidirish")}
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {managers.isFetching ? (
            <InputGroupAddon align="inline-end">
              <Spinner />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div role="listbox" aria-label={t("manager.managerPicker.menejerlar")} className="max-h-64 overflow-y-auto">
          {noneLabel && !needle ? (
            <Option selected={!value} onClick={() => pick(null)}>
              <UserRoundXIcon className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate text-muted-foreground">{noneLabel}</span>
            </Option>
          ) : null}
          {managers.isError ? (
            <Message>{t("common.royxatniYuklabBolmadi")}</Message>
          ) : !managers.data ? (
            <Message>{t("common.yuklanmoqda")}</Message>
          ) : options.length === 0 ? (
            <Message>
              {needle
                ? t("manager.managerPicker.bundayMenejerTopilmadi")
                : t("manager.managerPicker.tanlashMumkinBolganMenejer")}
            </Message>
          ) : (
            options.map((manager) => (
              <Option
                key={manager.id}
                selected={manager.id === value?.id}
                onClick={() => pick(manager)}
              >
                <UserRoundIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate">{manager.fullName}</span>
              </Option>
            ))
          )}
        </div>
        {footer ? <div className="mt-1 border-t pt-1">{footer(close)}</div> : null}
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
