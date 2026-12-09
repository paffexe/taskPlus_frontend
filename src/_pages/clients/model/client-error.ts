import type { FieldPath } from "react-hook-form";
import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT as NETWORK_ERROR,
  SERVER_ERROR_TEXT as SERVER_ERROR,
  TOO_MANY_REQUESTS_TEXT as TOO_MANY_REQUESTS,
} from "@/shared/api";
import type { ClientFormValues, ContactFormValues } from "./client-form";

/** Backend contact field → form field (the form calls the username "telegram"). */
const contactFields: Record<string, keyof ContactFormValues> = {
  fullName: "fullName",
  phone: "phone",
  telegramUsername: "telegram",
};

/** 400 messages about one field: "<field> ..." after an optional "contacts.<n>." (handoff §7). */
const invalidContactMessages: Record<keyof ContactFormValues, string> = {
  fullName: "Ism-familiyani tekshiring",
  phone: "Raqam + bilan boshlanib, 7–15 ta raqamdan iborat boʻlsin",
  telegram: "5–32 ta lotin harfi, raqam yoki _, birinchisi harf boʻlsin",
};

/** 409 "<field> is already taken". */
const takenMessages: Record<string, string> = {
  name: "Shu nomli mijoz allaqachon bor",
  phone: "Bu raqam boshqa kontaktga biriktirilgan",
  telegramUsername: "Bu username boshqa kontaktga biriktirilgan",
};

/** Messages about the head company, shown on the "Bosh kompaniya" field. */
const parentMessages: Record<string, string> = {
  "Head company not found": "Bu kompaniya topilmadi yoki arxivda. Boshqasini tanlang.",
  "A branch can't have its own branches": "Filialning filiali boʻlmaydi: bosh kompaniyani tanlang.",
  "A client can't be its own branch": "Mijoz oʻzining filiali boʻla olmaydi.",
  "A company with branches can't become a branch":
    "Filiallari bor kompaniyani filialga aylantirib boʻlmaydi.",
};

/** Status and archive messages (exact English text, handoff §7). */
const actionMessages: Record<string, string> = {
  "Restore the client first": "Avval mijozni arxivdan tiklang.",
  "Restore the contact first": "Avval kontaktni arxivdan tiklang.",
  "Client is already archived": "Mijoz allaqachon arxivda.",
  "Client is not archived": "Mijoz arxivda emas.",
  "Contact is already archived": "Kontakt allaqachon arxivda.",
  "Contact is not archived": "Kontakt arxivda emas.",
  "Archive the company's branches first": "Avval kompaniyaning filiallarini arxivlang.",
  "Restore the head company first": "Avval bosh kompaniyani arxivdan tiklang.",
  "Only archived clients can be deleted permanently":
    "Faqat arxivdagi mijozni butunlay oʻchirish mumkin.",
  "Delete the company's branches first": "Avval kompaniyaning filiallarini butunlay oʻchiring.",
  "Only archived contacts can be deleted permanently":
    "Faqat arxivdagi kontaktni butunlay oʻchirish mumkin.",
  "Client not found": "Mijoz topilmadi. Ehtimol, u oʻchirilgan.",
  "Client is still used by other records":
    "Mijozning loyihalari, buyurtmalari yoki oʻzgartirish soʻrovlari bor: avval ularni butunlay oʻchiring.",
  "Contact not found": "Kontakt topilmadi. Ehtimol, u oʻchirilgan.",
  ...parentMessages,
};

/** About the responsible manager (PUT /clients/:id/manager, POST /projects/reassign-manager). */
const managerMessages: Record<string, string> = {
  "managerId must be an active manager or head":
    "Bu xodim menejer boʻla olmaydi: u ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.",
  "toManagerId must be an active manager or head":
    "Yangi menejer ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.",
  "fromManagerId and toManagerId must differ": "Loyihalar shu menejerning oʻzida.",
};

/** Errors from changing a client's manager, and from moving its projects after it. */
export function getManagerError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  const known = managerMessages[error.message] ?? actionMessages[error.message];
  if (known) return known;
  if (error.status === 400) {
    if (error.messages.some((text) => text.startsWith("reason"))) {
      return "Sabab 500 belgidan oshmasin.";
    }
    return "Maʼlumotlar notoʻgʻri. Qayta urinib koʻring.";
  }
  if (error.status === 404) return actionMessages["Client not found"];
  return commonError(error);
}

/** Restoring fails with 409 when something it would bring back was taken meanwhile. */
const restoreConflicts: Record<string, string> = {
  "name is already taken": "Tiklab boʻlmadi: bu nom endi boshqa mijozda.",
  "phone is already taken": "Tiklab boʻlmadi: raqam endi boshqa kontaktda.",
  "telegramUsername is already taken": "Tiklab boʻlmadi: username endi boshqa kontaktda.",
};

function commonError(error: ApiError): string {
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return SERVER_ERROR;
}

/** Errors from archive, restore and delete, for clients and contacts. */
export function getClientActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  const known = actionMessages[error.message] ?? restoreConflicts[error.message];
  if (known) return known;
  if (error.status === 404) return actionMessages["Client not found"];
  return commonError(error);
}

/** "contacts.1.phone must ..." → { row: 1, field: "phone", rest: "must ..." }. */
function splitContactPath(text: string): { row: number | null; field: string; rest: string } {
  const match = /^contacts\.(\d+)\.(\w+)([\s\S]*)$/.exec(text);
  if (match) return { row: Number(match[1]), field: match[2], rest: match[3] };
  const [field = "", ...rest] = text.split(" ");
  return { row: null, field, rest: rest.join(" ") };
}

export type ClientFormError = { field?: FieldPath<ClientFormValues>; message: string };

/**
 * Errors from POST /clients and PATCH /clients/:id. `rowOf` maps the request's contact index
 * to the form row (empty rows are not sent).
 */
export function getClientFormError(error: unknown, rowOf: number[] = []): ClientFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };

  const parentMessage = parentMessages[error.message];
  if (parentMessage) return { field: "parent", message: parentMessage };
  const managerMessage = managerMessages[error.message];
  if (managerMessage) return { field: "manager", message: managerMessage };
  const known = actionMessages[error.message];
  if (known) return { message: known };

  const toContactField = (row: number, field: string) => {
    const formField = contactFields[field];
    const formRow = rowOf[row];
    return formField && formRow !== undefined
      ? (`contacts.${formRow}.${formField}` as const)
      : undefined;
  };

  if (error.status === 409) {
    const taken = /^(\w+) is already taken$/.exec(error.message);
    const message = (taken && takenMessages[taken[1]]) ?? "Bu maʼlumot boshqa mijozda bor";
    if (taken?.[1] === "name") return { field: "name", message };
    // The backend names the clashing row (`field: "contacts.1.phone"`); without it the
    // message goes on the form as a whole.
    const where = error.body?.field ? splitContactPath(error.body.field) : null;
    const field = where?.row != null ? toContactField(where.row, where.field) : undefined;
    return field ? { field, message } : { message: `${message}.` };
  }

  if (error.status === 400) {
    for (const text of error.messages) {
      const { row, field } = splitContactPath(text);
      if (row !== null) {
        const formField = toContactField(row, field);
        const key = contactFields[field];
        if (formField && key) return { field: formField, message: invalidContactMessages[key] };
      }
      if (field === "name") return { field: "name", message: "Nomini tekshiring" };
      if (field === "note") return { field: "note", message: "Izohni tekshiring" };
    }
    return { message: "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring." };
  }
  if (error.status === 404) return { message: actionMessages["Client not found"] };
  return { message: commonError(error) };
}

export type ContactFormError = { field?: keyof ContactFormValues; message: string };

/** Errors from adding or editing one contact. */
export function getContactFormError(error: unknown): ContactFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };
  const known = actionMessages[error.message];
  if (known) return { message: known };

  if (error.status === 409) {
    const taken = /^(\w+) is already taken$/.exec(error.message)?.[1];
    const field = taken ? contactFields[taken] : undefined;
    if (taken && field) return { field, message: takenMessages[taken] };
  }
  if (error.status === 400) {
    for (const text of error.messages) {
      const field = contactFields[text.split(" ")[0]];
      if (field) return { field, message: invalidContactMessages[field] };
    }
    return { message: "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring." };
  }
  if (error.status === 404) return { message: actionMessages["Contact not found"] };
  return { message: commonError(error) };
}
