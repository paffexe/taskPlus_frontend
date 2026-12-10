"use client";

import { useEffect, useState, type Ref } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CheckIcon, ChevronsUpDownIcon, FolderKanbanIcon, SearchIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Spinner } from "@/shared/ui/spinner";
import { projectQueries, type ProjectListItem } from "../api/projects";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 250;
/** Projects offered at a time; more are found by typing. */
const PICKER_SIZE = 20;

/** The picked project as a form keeps it: enough to show it without loading it again. */
export type PickedProject = {
  id: number;
  name: string;
  client: { id: number; name: string; parent?: { id: number; name: string } | null };
};

type ProjectPickerProps = {
  id?: string;
  value: PickedProject | null;
  /** `item`: the whole row, with its client and manager. */
  onChange: (value: PickedProject, item: ProjectListItem) => void;
  /** Only this client's own projects (an order may move only within its client). */
  clientId?: number;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** For the trigger button. */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** Searches active projects by project or client name; the client shows under each one. */
export function ProjectPicker({
  id,
  value,
  onChange,
  clientId,
  placeholder: placeholderProp,
  disabled,
  invalid,
  className,
  ref,
}: ProjectPickerProps) {
  const t = useTranslations();
  const placeholder = placeholderProp ?? t("common.chooseProject");
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => setSearch(next), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const projects = useQuery({
    ...projectQueries.list({
      search,
      clientId: clientId ?? null,
      archived: "false",
      sort: "name",
      order: "asc",
      page: 1,
      pageSize: PICKER_SIZE,
    }),
    placeholderData: keepPreviousData,
    enabled: open,
  });
  const options = projects.data?.items ?? [];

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
              <span className="truncate">{value.name}</span>
              <span className="truncate text-xs text-muted-foreground">{value.client.name}</span>
            </span>
          ) : (
            <span className="truncate text-muted-foreground">{placeholder}</span>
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
            placeholder={t("project.projectPicker.loyihaYokiMijozNomi")}
            aria-label={t("project.projectPicker.loyihaniQidirish")}
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {projects.isFetching ? (
            <InputGroupAddon align="inline-end">
              <Spinner />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div role="listbox" aria-label={t("common.loyihalar")} className="max-h-64 overflow-y-auto">
          {projects.isError ? (
            <Message>{t("common.royxatniYuklabBolmadi")}</Message>
          ) : !projects.data ? (
            <Message>{t("common.yuklanmoqda")}</Message>
          ) : options.length === 0 ? (
            <Message>
              {search
                ? t("project.projectPicker.bundayLoyihaTopilmadi")
                : clientId
                  ? t("project.projectPicker.buMijozdaBoshqaFaol")
                  : t("project.projectPicker.faolLoyihalarYoq")}
            </Message>
          ) : (
            options.map((project) => {
              const selected = project.id === value?.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() => {
                    onChange(
                      { id: project.id, name: project.name, client: project.client },
                      project,
                    );
                    setOpen(false);
                    setSearchText("");
                  }}
                >
                  <FolderKanbanIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{project.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {project.client.name}
                      {project.client.parent
                        ? ` ${t("project.projectPicker.branchOf", { company: project.client.parent.name })}`
                        : ""}
                    </span>
                  </span>
                  {selected ? <CheckIcon className="size-4" /> : null}
                </button>
              );
            })
          )}
        </div>
        {projects.data && projects.data.total > options.length ? (
          <p className="px-2 pb-1 text-xs text-muted-foreground">
            {t("common.moreSearchByName", { value: projects.data.total - options.length })}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return <p className="px-2 py-6 text-center text-muted-foreground">{children}</p>;
}
