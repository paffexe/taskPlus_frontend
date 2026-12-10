import type { FieldPath } from "react-hook-form";
import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { ClientFormValues, ContactFormValues } from "./client-form";
import type { Translator } from "@/shared/i18n";

/** Backend contact field → form field (the form calls the username "telegram"). */
const contactFields: Record<string, keyof ContactFormValues> = {
  fullName: "fullName",
  phone: "phone",
  telegramUsername: "telegram",
};

/** 400 messages about one field: "<field> ..." after an optional "contacts.<n>." (handoff §7). */
const invalidContactMessages = (t: Translator): Record<keyof ContactFormValues, string> => ({
  fullName: t("clients.clientError.fullName"),
  phone: t("clients.clientError.phoneFormat"),
  telegram: t("clients.clientError.telegram"),
});

/** 409 "<field> is already taken". */
const takenMessages = (t: Translator): Record<string, string> => ({
  name: t("clients.clientError.shuNomliMijozAllaqachon"),
  phone: t("clients.clientError.phoneTaken"),
  telegramUsername: t("clients.clientError.telegramUsername"),
});

/** Messages about the head company, shown on the "Bosh kompaniya" field. */
const parentMessages = (t: Translator): Record<string, string> => ({
  "Head company not found": t("clients.clientError.buKompaniyaTopilmadiYoki"),
  "A branch can't have its own branches": t("clients.clientError.filialningFilialiBolmaydiBosh"),
  "A client can't be its own branch": t("clients.clientError.mijozOziningFilialiBola"),
  "A company with branches can't become a branch":
    t("clients.clientError.filiallariBorKompaniyaniFilialga"),
});

/** Status and archive messages (exact English text, handoff §7). */
const actionMessages = (t: Translator): Record<string, string> => ({
  "Restore the client first": t("clients.clientError.avvalMijozniArxivdanTiklang"),
  "Restore the contact first": t("clients.clientError.avvalKontaktniArxivdanTiklang"),
  "Client is already archived": t("clients.clientError.mijozAllaqachonArxivda"),
  "Client is not archived": t("clients.clientError.mijozArxivdaEmas"),
  "Contact is already archived": t("clients.clientError.kontaktAllaqachonArxivda"),
  "Contact is not archived": t("clients.clientError.kontaktArxivdaEmas"),
  "Archive the company's branches first": t("clients.clientError.avvalKompaniyaningFiliallariniArxivlang"),
  "Restore the head company first": t("clients.clientError.avvalBoshKompaniyaniArxivdan"),
  "Only archived clients can be deleted permanently":
    t("clients.clientError.faqatArxivdagiMijozniButunlay"),
  "Delete the company's branches first": t("clients.clientError.avvalKompaniyaningFiliallariniButunlay"),
  "Only archived contacts can be deleted permanently":
    t("clients.clientError.faqatArxivdagiKontaktniButunlay"),
  "Client not found": t("clients.clientError.mijozTopilmadiEhtimolU"),
  "Client is still used by other records":
    t("clients.clientError.mijozningLoyihalariBuyurtmalariYoki"),
  "Contact not found": t("clients.clientError.kontaktTopilmadiEhtimolU"),
  ...parentMessages(t),
});

/** About the responsible manager (PUT /clients/:id/manager, POST /projects/reassign-manager). */
const managerMessages = (t: Translator): Record<string, string> => ({
  "managerId must be an active manager or head":
    t("clients.clientError.buXodimMenejerBola"),
  "toManagerId must be an active manager or head":
    t("clients.clientError.yangiMenejerIshdanKetgan"),
  "fromManagerId and toManagerId must differ": t("clients.clientError.loyihalarShuMenejerningOzida"),
});

/** Errors from changing a client's manager, and from moving its projects after it. */
export function getManagerError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = managerMessages(t)[error.message] ?? actionMessages(t)[error.message];
  if (known) return known;
  if (error.status === 400) {
    if (error.messages.some((text) => text.startsWith("reason"))) {
      return t("common.reasonMax");
    }
    return t("clients.clientError.malumotlarNotogriQaytaUrinib");
  }
  // i18n-ignore
  if (error.status === 404) return actionMessages(t)["Client not found"];
  return commonError(t, error);
}

/** Restoring fails with 409 when something it would bring back was taken meanwhile. */
const restoreConflicts = (t: Translator): Record<string, string> => ({
  "name is already taken": t("clients.clientError.tiklabBolmadiBuNom"),
  "phone is already taken": t("clients.clientError.tiklabBolmadiRaqamEndi"),
  "telegramUsername is already taken": t("clients.clientError.tiklabBolmadiUsernameEndi"),
});

function commonError(t: Translator, error: ApiError): string {
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Errors from archive, restore and delete, for clients and contacts. */
export function getClientActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = actionMessages(t)[error.message] ?? restoreConflicts(t)[error.message];
  if (known) return known;
  // i18n-ignore
  if (error.status === 404) return actionMessages(t)["Client not found"];
  return commonError(t, error);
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
export function getClientFormError(t: Translator, error: unknown, rowOf: number[] = []): ClientFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };

  const parentMessage = parentMessages(t)[error.message];
  if (parentMessage) return { field: "parent", message: parentMessage };
  const managerMessage = managerMessages(t)[error.message];
  if (managerMessage) return { field: "manager", message: managerMessage };
  const known = actionMessages(t)[error.message];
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
    const message = (taken && takenMessages(t)[taken[1]]) ?? t("clients.clientError.buMalumotBoshqaMijozda");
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
        if (formField && key) return { field: formField, message: invalidContactMessages(t)[key] };
      }
      if (field === "name") return { field: "name", message: t("common.checkName") };
      if (field === "note") return { field: "note", message: t("clients.clientError.izohniTekshiring") };
    }
    return { message: t("clients.clientError.malumotlarNotogriMaydonlarniTekshiring") };
  }
  // i18n-ignore
  if (error.status === 404) return { message: actionMessages(t)["Client not found"] };
  return { message: commonError(t, error) };
}

export type ContactFormError = { field?: keyof ContactFormValues; message: string };

/** Errors from adding or editing one contact. */
export function getContactFormError(t: Translator, error: unknown): ContactFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };
  const known = actionMessages(t)[error.message];
  if (known) return { message: known };

  if (error.status === 409) {
    const taken = /^(\w+) is already taken$/.exec(error.message)?.[1];
    const field = taken ? contactFields[taken] : undefined;
    if (taken && field) return { field, message: takenMessages(t)[taken] };
  }
  if (error.status === 400) {
    for (const text of error.messages) {
      const field = contactFields[text.split(" ")[0]];
      if (field) return { field, message: invalidContactMessages(t)[field] };
    }
    return { message: t("clients.clientError.malumotlarNotogriMaydonlarniTekshiring") };
  }
  // i18n-ignore
  if (error.status === 404) return { message: actionMessages(t)["Contact not found"] };
  return { message: commonError(t, error) };
}
