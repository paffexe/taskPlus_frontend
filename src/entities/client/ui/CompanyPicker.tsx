"use client";

import { useEffect, useState, type Ref } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2Icon,
  CheckIcon,
  ChevronsUpDownIcon,
  SearchIcon,
  StoreIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import {
  clientPickerQuery,
  type ClientPickerItem,
  type ClientRef,
  type PickerLevel,
} from "../api/client-picker";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 250;

type CompanyPickerProps = {
  id?: string;
  value: ClientRef | null;
  /** `item` has more about the company: its head company and manager. */
  onChange: (value: ClientRef, item: ClientPickerItem) => void;
  /** "head": head companies only (a branch's company); "all": branches too. */
  level?: PickerLevel;
  /** The client being edited: it can't be its own head company. */
  excludeId?: number;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** For the trigger button. */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** Searches active companies by name; branches show their head company under the name. */
export function CompanyPicker({
  id,
  value,
  onChange,
  level = "head",
  excludeId,
  placeholder: placeholderProp,
  disabled,
  invalid,
  className,
  ref,
}: CompanyPickerProps) {
  const t = useTranslations();
  const placeholder = placeholderProp ?? t("client.companyPicker.kompaniyaniTanlang");
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => setSearch(next), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const companies = useQuery({ ...clientPickerQuery(search, level), enabled: open });
  const options = companies.data?.items.filter((client) => client.id !== excludeId) ?? [];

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
          className={cn(
            "w-full justify-between font-normal aria-invalid:border-destructive",
            className,
          )}
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? value.name : placeholder}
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
            placeholder={t("client.companyPicker.kompaniyaNomi")}
            aria-label={t("client.companyPicker.kompaniyaniQidirish")}
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {companies.isFetching ? (
            <InputGroupAddon align="inline-end">
              <Spinner />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div role="listbox" aria-label={t("client.companyPicker.kompaniyalar")} className="max-h-64 overflow-y-auto">
          {companies.isError ? (
            <p className="px-2 py-6 text-center text-muted-foreground">
              {t("common.royxatniYuklabBolmadi")}
            </p>
          ) : !companies.data ? (
            <p className="px-2 py-6 text-center text-muted-foreground">{t("common.yuklanmoqda")}</p>
          ) : options.length === 0 ? (
            <p className="px-2 py-6 text-center text-muted-foreground">
              {search
                ? t("client.companyPicker.bundayKompaniyaTopilmadi")
                : level === "head"
                  ? t("client.companyPicker.boshKompaniyalarYoq")
                  : t("client.companyPicker.kompaniyalarYoq")}
            </p>
          ) : (
            options.map((client) => {
              const selected = client.id === value?.id;
              const Icon = client.parent ? StoreIcon : Building2Icon;
              return (
                <button
                  key={client.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() => {
                    onChange({ id: client.id, name: client.name }, client);
                    setOpen(false);
                    setSearchText("");
                  }}
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{client.name}</span>
                    {client.parent ? (
                      <span className="truncate text-xs text-muted-foreground">
                        {t("client.companyPicker.filiali", { name: client.parent.name })}
                      </span>
                    ) : null}
                  </span>
                  {selected ? <CheckIcon className="size-4" /> : null}
                </button>
              );
            })
          )}
        </div>
        {companies.data && companies.data.total > companies.data.items.length ? (
          <p className="px-2 pb-1 text-xs text-muted-foreground">
            {t("common.moreSearchByName", { value: companies.data.total - companies.data.items.length })}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
