import { ApiError } from "@/shared/api";
import {
  isWeakPasswordMessage,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import type { CredentialsFormValues } from "./credentials-form";
import type { Translator } from "@/shared/i18n";

const NETWORK_ERROR = (t: Translator) => t("shared.errors.network");
const SERVER_ERROR = (t: Translator) => t("shared.errors.server");
const TOO_MANY_REQUESTS = (t: Translator) => t("shared.errors.tooManyRequests");
const INVALID_DATA = (t: Translator) => t("account.accountError.malumotlarNotogriMaydonlarniTekshiring");

/** Errors from GET/PATCH /users/:id (handoff §6). */
export function getProfileErrorMessage(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR(t);
  if (error.status === 409) return t("account.accountError.buTelefonRaqamiBoshqa");
  if (error.status === 403) return t("account.accountError.buMalumotlarniOzgartirishgaRuxsatingiz");
  if (error.status === 400) return INVALID_DATA(t);
  return SERVER_ERROR(t);
}

type CredentialsField = Exclude<keyof CredentialsFormValues, "confirmPassword">;

/** A translated error, attached to a field when the backend message names one. */
export type CredentialsError = { field?: CredentialsField; message: string };

/**
 * Backend messages for PUT /users/me/credentials, keyed by their exact English text
 * (backend `front/FRONTEND_HANDOFF.md` §6 and `users/user-access.service.ts`).
 */
const credentialsMessages = (t: Translator): Record<string, CredentialsError> => ({
  "Current password is incorrect": { field: "currentPassword", message: t("account.accountError.joriyParolNotogri") },
  "username is already taken": { field: "username", message: t("account.accountError.buLoginBandBoshqasini") },
  "Username is not allowed": { field: "username", message: t("account.accountError.buLoginniIshlatibBolmaydi") },
  "You don't have a web login": { message: t("account.accountError.sizdaSaytgaKirishUchun") },
  "At least one of username or newPassword is required": {
    message: t("account.accountError.yangiLoginYokiYangi"),
  },
});

/** Errors from PUT /users/me/credentials (handoff §6). */
export function getCredentialsError(t: Translator, error: unknown): CredentialsError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR(t) };
  const known = credentialsMessages(t)[error.message];
  if (known) return known;
  if (isWeakPasswordMessage(error.message)) {
    return { field: "newPassword", message: translateWeakPasswordMessage(t, error.message) };
  }
  if (error.status === 409) return credentialsMessages(t)["username is already taken"];
  if (error.status === 429) return { message: TOO_MANY_REQUESTS(t) };
  if (error.status === 400) return { message: INVALID_DATA(t) };
  return { message: SERVER_ERROR(t) };
}
