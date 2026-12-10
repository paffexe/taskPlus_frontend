import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { RoleFormValues } from "./role-form";
import type { Translator } from "@/shared/i18n";

/** Backend messages about roles (roles.service.ts), keyed by their exact English text. */
const roleMessages = (t: Translator): Record<string, string> => ({
  "The super admin role always has every permission":
    t("settings.roleError.superAdminRoliDoim"),
  "You can't change a role you have": t("settings.roleError.ozingizdaBorRolniOzgartira"),
  "System roles can't be archived": t("settings.roleError.tizimRoliniArxivlabBolmaydi"),
  "Role is still assigned to employees — remove it from them first":
    t("settings.roleError.buRolHaliXodimlarga"),
  "Role is not archived": t("settings.roleError.rolArxivdaEmas"),
  "System roles can't be deleted": t("settings.roleError.tizimRoliniOchiribBolmaydi"),
  "Only archived roles can be deleted permanently":
    t("settings.roleError.faqatArxivdagiRolniButunlay"),
  "Role not found": t("settings.roleError.rolTopilmadiEhtimolU"),
  "Restore the role first": t("settings.roleError.avvalRolniArxivdanTiklang"),
  "You can't grant permissions you don't have": t(ERROR_KEYS.grantRule),
  "You do not have permission to do this": t(ERROR_KEYS.forbidden),
});

/** Errors from the archive, restore and delete actions, and the save requests. */
export function getRoleActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = roleMessages(t)[error.message];
  if (known) return known;
  // i18n-ignore
  if (error.message.startsWith("Unknown permission:")) return t(ERROR_KEYS.unknownPermission);
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  // i18n-ignore
  if (error.status === 404) return roleMessages(t)["Role not found"];
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

type RoleField = keyof RoleFormValues;

/** A translated error, on its field when the backend names one. */
export type RoleFormError = { field?: RoleField; message: string };

/** 400 validation messages start with the field name (class-validator). */
const invalidFieldMessages = (t: Translator): Record<RoleField, string> => ({
  key: t("settings.roleError.key"),
  name: t("settings.roleError.rolNominiTekshiring"),
  description: t("common.checkDescription"),
});

/** Errors from POST /roles and PATCH /roles/:id. */
export function getRoleFormError(t: Translator, error: unknown): RoleFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };
  if (error.message === "key is already taken") {
    return { field: "key", message: t("settings.roleError.buKalitBandBoshqasini") };
  }
  if (error.status === 400) {
    for (const message of error.messages) {
      const field = (Object.keys(invalidFieldMessages(t)) as RoleField[]).find((name) =>
        message.startsWith(`${name} `),
      );
      if (field) return { field, message: invalidFieldMessages(t)[field] };
    }
  }
  return { message: getRoleActionError(t, error) };
}
