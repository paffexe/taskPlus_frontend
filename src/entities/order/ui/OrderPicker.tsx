"use client";

import { useEffect, useState, type Ref } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CheckIcon, ChevronsUpDownIcon, ClipboardListIcon, SearchIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import type { Currency } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import { orderQueries } from "../api/orders";

const SEARCH_DELAY_MS = 250;
/** Orders offered at a time; more are found by typing. */
const PICKER_SIZE = 20;

/** The picked order as a form keeps it: enough to show it without loading it again. */
export type PickedOrder = {
  id: number;
  moduleName: string;
  client: { id: number; name: string };
  /** Missing for users without `orders.read_amounts`. */
  currency?: Currency;
};

type OrderPickerProps = {
  id?: string;
  value: PickedOrder | null;
  onChange: (value: PickedOrder | null) => void;
  /** Offer "no order" at the top (an expense may have none). */
  noneLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** For the trigger button. */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** Searches orders in any status (late payments happen) by order, project or client name. */
export function OrderPicker({
  id,
  value,
  onChange,
  noneLabel,
  placeholder = "Buyurtmani tanlang",
  disabled,
  invalid,
  className,
  ref,
}: OrderPickerProps) {
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => setSearch(next), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const orders = useQuery({
    ...orderQueries.list({
      search,
      archived: "false",
      // The newest first: payments are mostly for those.
      sort: "id",
      order: "desc",
      page: 1,
      pageSize: PICKER_SIZE,
    }),
    placeholderData: keepPreviousData,
    enabled: open,
  });
  const options = orders.data?.items ?? [];
  const pick = (order: PickedOrder | null) => {
    onChange(order);
    setOpen(false);
    setSearchText("");
  };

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
            "h-auto min-h-9 w-full justify-between py-1.5 font-normal aria-invalid:border-destructive",
            className,
          )}
        >
          {value ? (
            <span className="flex min-w-0 flex-col items-start text-left">
              <span className="truncate">{value.moduleName}</span>
              <span className="truncate text-xs text-muted-foreground">{value.client.name}</span>
            </span>
          ) : (
            <span className="truncate text-muted-foreground">{noneLabel ?? placeholder}</span>
          )}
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
            placeholder="Buyurtma, loyiha yoki mijoz"
            aria-label="Buyurtmani qidirish"
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {orders.isFetching ? (
            <InputGroupAddon align="inline-end">
              <Spinner />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div role="listbox" aria-label="Buyurtmalar" className="max-h-64 overflow-y-auto">
          {noneLabel && value ? (
            <button
              type="button"
              role="option"
              aria-selected={false}
              className="w-full rounded-md px-2 py-1.5 text-left text-muted-foreground outline-none hover:bg-muted focus-visible:bg-muted"
              onClick={() => pick(null)}
            >
              {noneLabel}
            </button>
          ) : null}
          {orders.isError ? (
            <Message>Roʻyxatni yuklab boʻlmadi.</Message>
          ) : !orders.data ? (
            <Message>Yuklanmoqda…</Message>
          ) : options.length === 0 ? (
            <Message>
              {search ? "Bunday buyurtma topilmadi." : "Buyurtmalar yoʻq."}
            </Message>
          ) : (
            options.map((order) => {
              const selected = order.id === value?.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() =>
                    pick({
                      id: order.id,
                      moduleName: order.moduleName,
                      client: order.client,
                      currency: order.currency,
                    })
                  }
                >
                  <ClipboardListIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{order.moduleName}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {order.client.name}, {order.project.name}
                    </span>
                  </span>
                  {selected ? <CheckIcon className="size-4" /> : null}
                </button>
              );
            })
          )}
        </div>
        {orders.data && orders.data.total > options.length ? (
          <p className="px-2 pb-1 text-xs text-muted-foreground">
            Yana {orders.data.total - options.length} ta: nomini yozib qidiring.
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return <p className="px-2 py-6 text-center text-muted-foreground">{children}</p>;
}
