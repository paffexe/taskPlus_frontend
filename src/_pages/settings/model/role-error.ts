import {
  ApiError,
  FORBIDDEN_TEXT,
  GRANT_RULE_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
  UNKNOWN_PERMISSION_TEXT,
} from "@/shared/api";
import type { RoleFormValues } from "./role-form";

/** Backend messages about roles (roles.service.ts), keyed by their exact English text. */
const roleMessages: Record<string, string> = {
  "The super admin role always has every permission":
    "Super admin roli doim barcha ruxsatlarga ega.",
  "You can't change a role you have": "Oʻzingizda bor rolni oʻzgartira olmaysiz.",
  "System roles can't be archived": "Tizim rolini arxivlab boʻlmaydi.",
  "Role is still assigned to employees — remove it from them first":
    "Bu rol hali xodimlarga biriktirilgan — avval ulardan olib tashlang.",
  "Role is not archived": "Rol arxivda emas.",
  "System roles can't be deleted": "Tizim rolini oʻchirib boʻlmaydi.",
  "Only archived roles can be deleted permanently":
    "Faqat arxivdagi rolni butunlay oʻchirish mumkin.",
  "Role not found": "Rol topilmadi. Ehtimol, u oʻchirilgan.",
  "Restore the role first": "Avval rolni arxivdan tiklang.",
  "You can't grant permissions you don't have": GRANT_RULE_TEXT,
  "You do not have permission to do this": FORBIDDEN_TEXT,
};

/** Errors from the archive, restore and delete actions, and the save requests. */
export function getRoleActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = roleMessages[error.message];
  if (known) return known;
  if (error.message.startsWith("Unknown permission:")) return UNKNOWN_PERMISSION_TEXT;
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 404) return roleMessages["Role not found"];
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}

type RoleField = keyof RoleFormValues;

/** A translated error, on its field when the backend names one. */
export type RoleFormError = { field?: RoleField; message: string };

/** 400 validation messages start with the field name (class-validator). */
const invalidFieldMessages: Record<RoleField, string> = {
  key: "2–50 belgi: kichik lotin harflari, raqamlar va _ ; harf bilan boshlanadi",
  name: "Rol nomini tekshiring",
  description: "Tavsifni tekshiring",
};

/** Errors from POST /roles and PATCH /roles/:id. */
export function getRoleFormError(error: unknown): RoleFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR_TEXT };
  if (error.message === "key is already taken") {
    return { field: "key", message: "Bu kalit band — boshqasini tanlang" };
  }
  if (error.status === 400) {
    for (const message of error.messages) {
      const field = (Object.keys(invalidFieldMessages) as RoleField[]).find((name) =>
        message.startsWith(`${name} `),
      );
      if (field) return { field, message: invalidFieldMessages[field] };
    }
  }
  return { message: getRoleActionError(error) };
}
