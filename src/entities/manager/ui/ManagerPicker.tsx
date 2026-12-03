"use client";

import { useState, type Ref } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, ChevronsUpDownIcon, SearchIcon, UserRoundIcon, UserRoundXIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import { managerQueries, type ManagerOption } from "../api/managers";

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
  placeholder = "Menejerni tanlang",
  disabled,
  invalid,
  className,
  ref,
}: ManagerPickerProps) {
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

  const pick = (manager: ManagerOption | null) => {
    onChange(manager);
    setOpen(false);
    setSearch("");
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
          className={cn("w-full justify-between font-normal aria-invalid:border-destructive", className)}
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? value.fullName : (noneLabel ?? placeholder)}
            {left ? <span className="text-muted-foreground"> (ishdan ketgan)</span> : null}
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
            placeholder="Ism-familiya"
            aria-label="Menejerni qidirish"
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
        <div role="listbox" aria-label="Menejerlar" className="max-h-64 overflow-y-auto">
          {noneLabel && !needle ? (
            <Option selected={!value} onClick={() => pick(null)}>
              <UserRoundXIcon className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate text-muted-foreground">{noneLabel}</span>
            </Option>
          ) : null}
          {managers.isError ? (
            <Message>Roʻyxatni yuklab boʻlmadi.</Message>
          ) : !managers.data ? (
            <Message>Yuklanmoqda…</Message>
          ) : options.length === 0 ? (
            <Message>
              {needle
                ? "Bunday menejer topilmadi."
                : "Tanlash mumkin boʻlgan menejer yoʻq: xodimga “Menejer” yoki “Rahbar” rolini bering."}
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
