import Joi from "joi";
import { formatPhone } from "@/shared/lib/phone";
import type {
  CreateClientDto,
  NewContactDto,
  UpdateClientDto,
  UpdateContactDto,
} from "../api/client-mutations";
import { MANAGER_REASON_MAX_LENGTH, type ManagerRef, type PickedManager } from "@/entities/manager";
import type { ClientRef, ContactView } from "../api/clients";
import type { Translator } from "@/shared/i18n";

/** Backend limits (handoff §7). */
export const CLIENT_NAME_MAX_LENGTH = 200;
export const CLIENT_NOTE_MAX_LENGTH = 2000;
export const CONTACT_NAME_MAX_LENGTH = 150;
/** 32 characters, plus an "@" typed in front. */
export const TELEGRAM_INPUT_MAX_LENGTH = 33;
export const MAX_NEW_CONTACTS = 50;
/** What the phone field starts with: most contacts are in Uzbekistan, other numbers work too. */
export const PHONE_START = "+998 ";

export type ClientKind = "head" | "branch";

/** A contact as typed: one row of the "new client" form, or the contact dialog. */
export type ContactFormValues = { fullName: string; phone: string; telegram: string };

export type ClientFormValues = {
  kind: ClientKind;
  /** The head company of a branch. */
  parent: ClientRef | null;
  name: string;
  note: string;
  /** `null` = none. Editing changes it with its own request (PUT /clients/:id/manager). */
  manager: PickedManager | null;
  /** Editing, when the manager changes: why (kept in the manager history). */
  managerReason: string;
  /** Editing, when the manager changes: move the old one's projects here to the new one. */
  moveProjects: boolean;
  /** Only when creating; rows left empty are skipped. */
  contacts: ContactFormValues[];
};

export const emptyContactRow: ContactFormValues = {
  fullName: "",
  phone: PHONE_START,
  telegram: "",
};

/** The backend drops these characters from a phone number before checking it. */
const PHONE_SEPARATORS = /[\s\-().]/g;

export function createContactFormSchema(t: Translator) {
  return Joi.object<ContactFormValues>({
    fullName: Joi.string()
      .trim()
      .replace(/\s+/g, " ")
      .max(CONTACT_NAME_MAX_LENGTH)
      .required()
      .messages({
        "string.empty": t("clients.clientForm.ismFamiliyaniKiriting"),
        "any.required": t("clients.clientForm.ismFamiliyaniKiriting"),
        "string.max": t("clients.clientForm.ismFamiliyaBelgidanOshmasin", { contactNameMaxLength: CONTACT_NAME_MAX_LENGTH }),
      }),
    phone: Joi.string()
      .replace(PHONE_SEPARATORS, "")
      .invalid("+", "+998")
      .pattern(/^\+\d{7,15}$/)
      .required()
      .messages({
        "string.empty": t("clients.clientForm.telefonRaqaminiKiriting"),
        "any.invalid": t("clients.clientForm.telefonRaqaminiKiriting"),
        "string.pattern.base": t("clients.clientForm.phoneFormat"),
      }),
    telegram: Joi.string()
      .allow("")
      .trim()
      .replace(/^@/, "")
      .lowercase()
      .pattern(/^[a-z][a-z0-9_]{4,31}$/)
      .messages({
        "string.pattern.base": t("clients.clientForm.n532TaLotin"),
      }),
  });
}

/** A row with nothing typed in it (the phone field starts filled with "+998"). */
export function isBlankContactRow(row: ContactFormValues): boolean {
  return (
    !row.fullName.trim() &&
    ["", "+", "+998"].includes(row.phone.replace(PHONE_SEPARATORS, "")) &&
    !row.telegram.trim().replace(/^@/, "")
  );
}

const blankRowSchema = Joi.object({
  fullName: Joi.string().trim().valid(""),
  phone: Joi.string().replace(PHONE_SEPARATORS, "").valid("", "+", "+998"),
  telegram: Joi.string().trim().replace(/^@/, "").valid(""),
});

export function createClientFormSchema(t: Translator) {
  return Joi.object<ClientFormValues>({
    kind: Joi.string().valid("head", "branch").required(),
    parent: Joi.when("kind", {
      is: "branch",
      then: Joi.object({ id: Joi.number().required(), name: Joi.string().allow("") })
        .required()
        .messages({
          "any.required": t("clients.clientForm.boshKompaniyaniTanlang"),
          "object.base": t("clients.clientForm.boshKompaniyaniTanlang"),
        }),
      otherwise: Joi.any(),
    }),
    name: Joi.string()
      .trim()
      .replace(/\s+/g, " ")
      .max(CLIENT_NAME_MAX_LENGTH)
      .required()
      .messages({
        "string.empty": t("clients.clientForm.nominiKiriting"),
        "any.required": t("clients.clientForm.nominiKiriting"),
        "string.max": t("clients.clientForm.nomiBelgidanOshmasin", { clientNameMaxLength: CLIENT_NAME_MAX_LENGTH }),
      }),
    note: Joi.string()
      .allow("")
      .trim()
      .max(CLIENT_NOTE_MAX_LENGTH)
      .messages({ "string.max": t("clients.clientForm.izohBelgidanOshmasin", { clientNoteMaxLength: CLIENT_NOTE_MAX_LENGTH }) }),
    manager: Joi.object({
      id: Joi.number().required(),
      fullName: Joi.string().allow(""),
      active: Joi.boolean(),
    }).allow(null),
    managerReason: Joi.string()
      .allow("")
      .trim()
      .max(MANAGER_REASON_MAX_LENGTH)
      .messages({ "string.max": t("clients.clientForm.sababBelgidanOshmasin", { managerReasonMaxLength: MANAGER_REASON_MAX_LENGTH }) }),
    moveProjects: Joi.boolean(),
    // Empty rows are left alone (and skipped when saving); the rest must be complete.
    contacts: Joi.array()
      .max(MAX_NEW_CONTACTS)
      .items(Joi.any().when(blankRowSchema, { then: Joi.any(), otherwise: createContactFormSchema(t) })),
  });
}

/** The head company a new branch starts under, with its manager (the branch's default). */
export type NewBranchParent = ClientRef & { manager?: PickedManager | null };

export function newClientFormValues(parent: NewBranchParent | null = null): ClientFormValues {
  return {
    kind: parent ? "branch" : "head",
    parent: parent ? { id: parent.id, name: parent.name } : null,
    name: "",
    note: "",
    manager: inheritedManager(parent?.manager ?? null),
    managerReason: "",
    moveProjects: true,
    contacts: [{ ...emptyContactRow }],
  };
}

/** A head company's manager, as a new branch's default; one who left is not offered. */
export function inheritedManager(manager: PickedManager | null): PickedManager | null {
  return manager && manager.active !== false ? manager : null;
}

/** What the edit form needs to know about a client (a list row or a card both have it). */
export type ClientEditTarget = {
  id: number;
  name: string;
  note: string | null;
  parent: ClientRef | null;
  /** Active branches: a company that has some can't become a branch. */
  branchesCount: number;
  manager: ManagerRef | null;
};

export function toClientFormValues(client: ClientEditTarget): ClientFormValues {
  return {
    kind: client.parent ? "branch" : "head",
    parent: client.parent,
    name: client.name,
    note: client.note ?? "",
    manager: client.manager,
    managerReason: "",
    moveProjects: true,
    contacts: [],
  };
}

function toNewContactDto(row: ContactFormValues): NewContactDto {
  const dto: NewContactDto = { fullName: row.fullName, phone: row.phone };
  if (row.telegram) dto.telegramUsername = row.telegram;
  return dto;
}

/** Values are already normalized by the schema; empty contact rows are left out. */
export function toCreateClientDto(values: ClientFormValues): {
  dto: CreateClientDto;
  /** Index in the request's `contacts` → index of the form row, to place errors. */
  rowOf: number[];
} {
  const dto: CreateClientDto = { name: values.name };
  if (values.kind === "branch" && values.parent) dto.parentId = values.parent.id;
  if (values.note) dto.note = values.note;
  // Always said outright: what the form shows is what is saved (no hidden inheritance).
  dto.managerId = values.manager?.id ?? null;
  const rowOf: number[] = [];
  const contacts: NewContactDto[] = [];
  values.contacts.forEach((row, index) => {
    if (isBlankContactRow(row)) return;
    rowOf.push(index);
    contacts.push(toNewContactDto(row));
  });
  if (contacts.length) dto.contacts = contacts;
  return { dto, rowOf };
}

/** Whether the edit form picked another manager (or none) than the client has. */
export function isManagerChanged(values: ClientFormValues, client: ClientEditTarget): boolean {
  return (values.manager?.id ?? null) !== (client.manager?.id ?? null);
}

/** PATCH body with only what changed, so the audit log shows just that. */
export function toUpdateClientDto(
  values: ClientFormValues,
  client: ClientEditTarget,
): UpdateClientDto {
  const dto: UpdateClientDto = {};
  if (values.name !== client.name) dto.name = values.name;
  const note = values.note || null;
  if (note !== client.note) dto.note = note;
  const parentId = values.kind === "branch" ? (values.parent?.id ?? null) : null;
  if (parentId !== (client.parent?.id ?? null)) dto.parentId = parentId;
  return dto;
}

export function toContactFormValues(contact: ContactView | null): ContactFormValues {
  if (!contact) return { ...emptyContactRow };
  return {
    fullName: contact.fullName,
    phone: formatPhone(contact.phone),
    telegram: contact.telegramUsername ?? "",
  };
}

export function toCreateContactDto(values: ContactFormValues): NewContactDto {
  return toNewContactDto(values);
}

/** Only the changed fields; an emptied username is sent as `null`, which clears it. */
export function toUpdateContactDto(
  values: ContactFormValues,
  contact: ContactView,
): UpdateContactDto {
  const dto: UpdateContactDto = {};
  if (values.fullName !== contact.fullName) dto.fullName = values.fullName;
  if (values.phone !== contact.phone) dto.phone = values.phone;
  const telegram = values.telegram || null;
  if (telegram !== contact.telegramUsername) dto.telegramUsername = telegram;
  return dto;
}
