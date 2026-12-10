import Joi from "joi";
import type { Translator } from "@/shared/i18n";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, passwordByteLength } from "./password-strength";

/** Backend login name rule: 3–50 of a-z, 0-9, ".", "_", "-"; stored lowercase. */
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 50;

/** Required login name, trimmed and lowercased like the backend stores it. */
export function usernameRule(t: Translator) {
  return Joi.string()
    .trim()
    .lowercase()
    .min(USERNAME_MIN_LENGTH)
    .max(USERNAME_MAX_LENGTH)
    .pattern(/^[a-z0-9._-]+$/)
    .required()
    .messages({
      "string.empty": t("shared.credentialFields.loginniKiriting"),
      "any.required": t("shared.credentialFields.loginniKiriting"),
      "string.min": t("shared.credentialFields.loginKamidaTaBelgidan", { usernameMinLength: USERNAME_MIN_LENGTH }),
      "string.max": t("shared.credentialFields.loginBelgidanOshmasligiKerak", { usernameMaxLength: USERNAME_MAX_LENGTH }),
      "string.pattern.base": t("shared.credentialFields.faqatLotinHarflariRaqamlar"),
    });
}

/**
 * A new password: at least 8 characters and at most 72 bytes. Strength (zxcvbn) is checked
 * separately, with the checker from password-strength.ts. Add `.required()` or `.allow("")`.
 */
export function newPasswordRule(t: Translator) {
  return Joi.string()
    .min(PASSWORD_MIN_LENGTH)
    .custom((value: string, helpers) =>
      passwordByteLength(value) > PASSWORD_MAX_BYTES ? helpers.error("string.maxBytes") : value,
    )
    .messages({
      "string.empty": t("shared.credentialFields.yangiParolniKiriting"),
      "any.required": t("shared.credentialFields.yangiParolniKiriting"),
      "string.min": t("shared.credentialFields.parolKamidaTaBelgidan", { passwordMinLength: PASSWORD_MIN_LENGTH }),
      "string.maxBytes": t("shared.credentialFields.parolJudaUzun"),
    });
}
