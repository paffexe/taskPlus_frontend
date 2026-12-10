import { ApiError, ERROR_KEYS } from "@/shared/api";
import {
  isWeakPasswordMessage,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import type { LoginFormValues } from "./login-form";
import type { Translator } from "@/shared/i18n";

/** Messages of PUT and DELETE /users/:id/credentials (handoff §6), by their exact English text. */
const actionMessages = (t: Translator): Record<string, string> => ({
  "You do not have permission to do this": t(ERROR_KEYS.forbidden),
  "You can't change a user who has more access than you":
    t("settings.loginError.sizdanKoproqRuxsatgaEga"),
  "Use your profile to change your own login":
    t("settings.loginError.ozLoginingizniMeningHisobim"),
  "You can't remove your own login": t("settings.loginError.ozLoginingizniOlibTashlay"),
  "Employee has no web login": t("settings.loginError.xodimdaSaytgaKirishLogini"),
  "The last super admin with a login can't lose it":
    t("settings.loginError.loginliYagonaSuperAdmindan"),
  "Restore the employee first": t("settings.loginError.avvalXodimniArxivdanTiklang"),
  "Restore the employee before editing": t("settings.loginError.avvalXodimniArxivdanTiklang"),
  "Employee not found": t("settings.loginError.xodimTopilmadiEhtimolU"),
});

/** Errors from removing a login (and anything the form can't put on a field). */
export function getLoginActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = actionMessages(t)[error.message];
  if (known) return known;
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  // i18n-ignore
  if (error.status === 404) return actionMessages(t)["Employee not found"];
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** A translated error from PUT /users/:id/credentials, on its field when it names one. */
export type LoginFormError = {
  field?: Exclude<keyof LoginFormValues, "confirmPassword">;
  message: string;
};

/** Errors from setting an employee's web login. */
export function getLoginFormError(t: Translator, error: unknown): LoginFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };
  const message = error.message;
  if (message === "username is already taken") {
    return { field: "username", message: t("settings.loginError.buLoginBandBoshqasini") };
  }
  if (message === "Username is not allowed" || message.startsWith("username must")) {
    return { field: "username", message: t("settings.loginError.faqatLotinHarflariRaqamlar") };
  }
  if (isWeakPasswordMessage(message)) {
    return { field: "password", message: translateWeakPasswordMessage(t, message) };
  }
  if (message.startsWith("password must")) {
    return { field: "password", message: t("settings.loginError.parol8BelgidanQisqa") };
  }
  return { message: getLoginActionError(t, error) };
}
