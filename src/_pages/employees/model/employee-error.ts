import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { EmployeeFormValues } from "./employee-form";
import type { Translator } from "@/shared/i18n";

type EmployeeField = keyof EmployeeFormValues;

/** A translated error, attached to a field when the backend names one. */
export type EmployeeFormError = { field?: EmployeeField; message: string };

/** 409 `"<field> is already taken"` (handoff §6). */
const conflicts = (t: Translator): Record<string, EmployeeFormError> => ({
  "phone is already taken": {
    field: "phone",
    message: t("employees.employeeError.buTelefonRaqamiBoshqa"),
  },
  "telegramId is already taken": {
    field: "telegramId",
    message: t("employees.employeeError.buTelegramIdBoshqa"),
  },
});

/**
 * 400 validation messages start with the field name (class-validator). The form checks the
 * same rules first, so these only show if the two ever disagree.
 */
const invalidFieldMessages = (t: Translator): Record<EmployeeField, string> => ({
  fullName: t("employees.employeeError.fullName"),
  phone: t("employees.employeeError.phone"),
  telegramId: t("employees.employeeError.telegramId"),
  department: t("employees.employeeError.department"),
  position: t("employees.employeeError.position"),
  hiredAt: t("employees.employeeError.hiredAt"),
});

/**
 * Messages from the access rules and status checks (handoff §6), keyed by their exact
 * English text. A 403 with one of these is shown to the user as it is, translated.
 */
const actionMessages = (t: Translator): Record<string, string> => ({
  "You can't deactivate yourself": t("employees.employeeError.ozingizniBloklayOlmaysiz"),
  "You can't archive yourself": t("employees.employeeError.ozingizniArxivlayOlmaysiz"),
  "You can't delete yourself": t("employees.employeeError.ozingizniOchiraOlmaysiz"),
  "You can't change a user who has more access than you":
    t("employees.employeeError.sizdanKoproqRuxsatgaEga"),
  "At least one active super admin must remain": t("employees.employeeError.kamidaBittaFaolSuper"),
  "Restore the employee before editing": t("employees.employeeError.tahrirlashUchunAvvalXodimni"),
  "Restore the employee first": t("employees.employeeError.avvalXodimniArxivdanTiklang"),
  "Employee is already archived": t("employees.employeeError.xodimAllaqachonArxivda"),
  "Employee is not archived": t("employees.employeeError.xodimArxivdaEmas"),
  "Only archived employees can be deleted permanently":
    t("employees.employeeError.faqatArxivdagiXodimniButunlay"),
  "Employee not found": t("employees.employeeError.xodimTopilmadiEhtimolU"),
  "Employee is still used by other records":
    t("employees.employeeError.xodimMijozLoyihaBuyurtma"),
  "You do not have permission to do this": t(ERROR_KEYS.forbidden),
  "You can't change your own access": t("employees.employeeError.ozRolVaRuxsatlaringizni"),
  "You can't grant permissions you don't have": t(ERROR_KEYS.grantRule),
  "Only a super admin can give or remove the super admin role":
    t("employees.employeeError.superAdminRoliniFaqat"),
});

/** Messages that name an item: "Unknown role: 7", "Unknown permission: orders.read". */
const unknownItemMessages = (t: Translator): [prefix: string, message: string][] => [
  // i18n-ignore
  ["Unknown role:", t("employees.employeeError.tanlanganRollardanBiriOchirilgan")],
  // i18n-ignore
  ["Unknown permission:", t(ERROR_KEYS.unknownPermission)],
];

/** Errors from the status, archive and delete actions. */
export function getEmployeeActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = actionMessages(t)[error.message];
  if (known) return known;
  const unknownItem = unknownItemMessages(t).find(([prefix]) => error.message.startsWith(prefix));
  if (unknownItem) return unknownItem[1];
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  // i18n-ignore
  if (error.status === 404) return actionMessages(t)["Employee not found"];
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Errors from POST /users and PATCH /users/:id. */
export function getEmployeeFormError(t: Translator, error: unknown): EmployeeFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };

  const conflict = conflicts(t)[error.message];
  if (conflict) return conflict;
  const known = actionMessages(t)[error.message];
  if (known) return { message: known };

  if (error.status === 400) {
    for (const message of error.messages) {
      const field = (Object.keys(invalidFieldMessages(t)) as EmployeeField[]).find((name) =>
        message.startsWith(`${name} `),
      );
      if (field) return { field, message: invalidFieldMessages(t)[field] };
    }
    return { message: t("employees.employeeError.malumotlarNotogriMaydonlarniTekshiring") };
  }
  if (error.status === 403) return { message: t(ERROR_KEYS.forbidden) };
  if (error.status === 429) return { message: t(ERROR_KEYS.tooManyRequests) };
  return { message: t(ERROR_KEYS.server) };
}
