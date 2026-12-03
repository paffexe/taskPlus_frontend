"use client";

import { useEffect, useState, type Ref } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2Icon, CheckIcon, ChevronsUpDownIcon, SearchIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import { clientsQueries, type ClientRef } from "../api/clients";

const SEARCH_DELAY_MS = 250;

type ParentCompanyPickerProps = {
  id?: string;
  value: ClientRef | null;
  onChange: (value: ClientRef) => void;
  /** The client being edited: it can't be its own head company. */
  excludeId?: number;
  disabled?: boolean;
  invalid?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

/** "Bosh kompaniya" field: searches active head companies by name. */
export function ParentCompanyPicker({
  id,
  value,
  onChange,
  excludeId,
  disabled,
  invalid,
  ref,
}: ParentCompanyPickerProps) {
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => setSearch(next), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const heads = useQuery({ ...clientsQueries.heads(search), enabled: open });
  const options = heads.data?.items.filter((client) => client.id !== excludeId) ?? [];

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearchText("");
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
          className="w-full justify-between font-normal aria-invalid:border-destructive"
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? value.name : "Kompaniyani tanlang"}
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
            placeholder="Kompaniya nomi"
            aria-label="Kompaniyani qidirish"
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {heads.isFetching ? (
            <InputGroupAddon align="inline-end">
              <Spinner />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div role="listbox" aria-label="Bosh kompaniyalar" className="max-h-64 overflow-y-auto">
          {heads.isError ? (
            <p className="px-2 py-6 text-center text-muted-foreground">
              Roʻyxatni yuklab boʻlmadi.
            </p>
          ) : !heads.data ? (
            <p className="px-2 py-6 text-center text-muted-foreground">Yuklanmoqda…</p>
          ) : options.length === 0 ? (
            <p className="px-2 py-6 text-center text-muted-foreground">
              {search ? "Bunday kompaniya topilmadi." : "Bosh kompaniyalar yoʻq."}
            </p>
          ) : (
            options.map((client) => {
              const selected = client.id === value?.id;
              return (
                <button
                  key={client.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() => {
                    onChange({ id: client.id, name: client.name });
                    setOpen(false);
                    setSearchText("");
                  }}
                >
                  <Building2Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">{client.name}</span>
                  {selected ? <CheckIcon className="size-4" /> : null}
                </button>
              );
            })
          )}
        </div>
        {heads.data && heads.data.total > heads.data.items.length ? (
          <p className="px-2 pb-1 text-xs text-muted-foreground">
            Yana {heads.data.total - heads.data.items.length} ta: nomini yozib qidiring.
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
