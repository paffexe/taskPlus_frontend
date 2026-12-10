"use client";

import { useEffect, useState, type Ref } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BriefcaseIcon, CheckIcon, ChevronsUpDownIcon, SearchIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { formatMoney } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import { serviceQueries, type ServiceListItem } from "../api/services";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 250;
/** Services offered at a time; more are found by typing. */
const PICKER_SIZE = 30;

/** The picked service as a form keeps it. */
export type PickedService = { id: number; name: string };

type ServicePickerProps = {
  id?: string;
  value: PickedService | null;
  /** `item`: the whole row, with its default price. */
  onChange: (value: PickedService, item: ServiceListItem) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** For the trigger button. */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** Searches active catalogue services by name; each one shows its category and default price. */
export function ServicePicker({
  id,
  value,
  onChange,
  placeholder: placeholderProp,
  disabled,
  invalid,
  className,
  ref,
}: ServicePickerProps) {
  const t = useTranslations();
  const placeholder = placeholderProp ?? t("common.chooseService");
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => setSearch(next), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const services = useQuery({
    ...serviceQueries.list({
      search,
      archived: "false",
      sort: "name",
      order: "asc",
      page: 1,
      pageSize: PICKER_SIZE,
    }),
    placeholderData: keepPreviousData,
    enabled: open,
  });
  const options = services.data?.items ?? [];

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
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-72 p-1.5">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            autoFocus
            placeholder={t("service.servicePicker.xizmatNomi")}
            aria-label={t("service.servicePicker.xizmatniQidirish")}
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {services.isFetching ? (
            <InputGroupAddon align="inline-end">
              <Spinner />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div role="listbox" aria-label={t("common.xizmatlar")} className="max-h-64 overflow-y-auto">
          {services.isError ? (
            <Message>{t("common.royxatniYuklabBolmadi")}</Message>
          ) : !services.data ? (
            <Message>{t("common.yuklanmoqda")}</Message>
          ) : options.length === 0 ? (
            <Message>{search ? t("service.servicePicker.bundayXizmatTopilmadi") : t("service.servicePicker.faolXizmatlarYoq")}</Message>
          ) : (
            options.map((service) => {
              const selected = service.id === value?.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() => {
                    onChange({ id: service.id, name: service.name }, service);
                    setOpen(false);
                    setSearchText("");
                  }}
                >
                  <BriefcaseIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{service.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {service.category.name}
                      {service.defaultPrice && service.currency
                        ? `, ${formatMoney(service.defaultPrice, service.currency)}`
                        : ""}
                    </span>
                  </span>
                  {selected ? <CheckIcon className="size-4" /> : null}
                </button>
              );
            })
          )}
        </div>
        {services.data && services.data.total > options.length ? (
          <p className="px-2 pb-1 text-xs text-muted-foreground">
            {t("common.moreSearchByName", { value: services.data.total - options.length })}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return <p className="px-2 py-6 text-center text-muted-foreground">{children}</p>;
}
