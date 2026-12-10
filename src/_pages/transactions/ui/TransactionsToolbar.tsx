"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SearchIcon, XIcon } from "lucide-react";
import { TRANSACTION_TYPES, transactionTypeLabels, type TransactionType } from "@/entities/transaction";
import { CURRENCIES, type Currency } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { DatePicker } from "@/shared/ui/date-picker";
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
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  STATE_FILTERS,
  hasActiveTransactionFilters,
  type StateFilter,
  type TransactionFilters,
} from "../model/transaction-filters";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const SEARCH_DELAY_MS = 300;

const stateLabels = (t: Translator): Record<StateFilter, string> => ({
  all: t("transactions.transactionsToolbar.all"),
  draft: t("transactions.transactionsToolbar.draft"),
  approved: t("transactions.transactionsToolbar.approved"),
  archived: t("transactions.transactionsToolbar.archived"),
});

type TransactionsToolbarProps = {
  filters: TransactionFilters;
  /** The approval page: every row is a draft, so no status and no reversals. */
  draftsOnly: boolean;
  onChange: (patch: Partial<TransactionFilters>) => void;
  onReset: () => void;
  /** Page buttons, at the end of the first row. */
  actions?: ReactNode;
};

export function TransactionsToolbar({
  filters,
  draftsOnly,
  onChange,
  onReset,
  actions,
}: TransactionsToolbarProps) {
  const t = useTranslations();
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

  const types = draftsOnly
    ? TRANSACTION_TYPES.filter((type) => type !== "REVERSAL")
    : TRANSACTION_TYPES;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filters.type ?? "ALL"}
          onValueChange={(value) =>
            onChange({ type: value === "ALL" ? null : (value as TransactionType) })
          }
          className="max-w-full overflow-x-auto overflow-y-hidden"
        >
          <TabsList aria-label={t("transactions.transactionsToolbar.tranzaksiyaTuri")}>
            <TabsTrigger value="ALL">{t("common.hammasi")}</TabsTrigger>
            {types.map((type) => (
              <TabsTrigger key={type} value={type}>
                {transactionTypeLabels(t)[type]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {actions ? <div className="self-end sm:self-auto">{actions}</div> : null}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <InputGroup className="col-span-2 w-full sm:w-auto sm:min-w-40 sm:max-w-64 sm:flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            className="[&::-webkit-search-cancel-button]:appearance-none"
            placeholder={t("transactions.transactionsToolbar.tolovchiChekIzoh")}
            aria-label={t("transactions.transactionsToolbar.tranzaksiyalarniQidirish")}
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

        {draftsOnly ? null : (
          <Select
            value={filters.state}
            onValueChange={(state) => onChange({ state: state as StateFilter })}
          >
            <SelectTrigger className="w-full sm:w-42" aria-label={t("common.holat")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STATE_FILTERS.map((state) => (
                  <SelectItem key={state} value={state}>
                    {stateLabels(t)[state]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}

        <Select
          value={filters.currency ?? "ALL"}
          onValueChange={(value) =>
            onChange({ currency: value === "ALL" ? null : (value as Currency) })
          }
        >
          <SelectTrigger className="w-full sm:w-42" aria-label={t("common.valyuta")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="ALL">{t("transactions.transactionsToolbar.barchaValyutalar")}</SelectItem>
              {CURRENCIES.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currency}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <DatePicker
          aria-label={t("transactions.transactionsToolbar.qaysiSanadan")}
          value={filters.from}
          // A start after the end would find nothing: drop the end.
          onChange={(from) =>
            onChange(from && filters.to && from > filters.to ? { from, to: "" } : { from })
          }
          placeholder={t("transactions.transactionsToolbar.sanadan")}
          clearable
          className="w-full sm:w-36"
        />
        <DatePicker
          aria-label={t("transactions.transactionsToolbar.qaysiSanagacha")}
          value={filters.to}
          onChange={(to) =>
            onChange(to && filters.from && to < filters.from ? { to, from: "" } : { to })
          }
          placeholder={t("transactions.transactionsToolbar.sanagacha")}
          clearable
          className="w-full sm:w-36"
        />

        {hasActiveTransactionFilters(filters) ? (
          <Button variant="ghost" className="justify-self-start" onClick={onReset}>
            <XIcon data-icon="inline-start" />
            {t("common.tozalash")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
