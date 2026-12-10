import { ApiError } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Turns a failed login request into a message for the user, in Uzbek (handoff §4). */
export function getLoginErrorMessage(t: Translator, error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      // The backend answers 401 for every failure (unknown user, wrong password, inactive).
      case 401:
        return t("login.loginError.loginYokiParolNotogri");
      case 400:
        return t("login.loginError.malumotlarNotogriLoginVa");
      case 403:
        return t("login.loginError.serverBuManzildanKelgan");
      case 429:
        return t("shared.errors.tooManyRequests");
      default:
        return t("shared.errors.server");
    }
  }
  return t("shared.errors.network");
}
