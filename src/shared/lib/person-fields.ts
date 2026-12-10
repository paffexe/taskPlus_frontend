import Joi from "joi";
import type { Translator } from "@/shared/i18n";
import { UZ_PHONE_DIGITS } from "./phone";

/** Backend limit for `fullName` on employees (handoff §6, CreateUserDto). */
export const FULL_NAME_MAX_LENGTH = 150;

/** Required full name: trimmed, at most 150 characters. */
export function fullNameRule(t: Translator) {
  return Joi.string()
    .trim()
    .max(FULL_NAME_MAX_LENGTH)
    .required()
    .messages({
      "string.empty": t("shared.personFields.fullNameRequired"),
      "any.required": t("shared.personFields.fullNameRequired"),
      "string.max": t("shared.personFields.fullNameMax", { max: FULL_NAME_MAX_LENGTH }),
    });
}

/**
 * Optional Uzbek phone: the 9 digits after the fixed "+998" (see shared/lib/phone.ts).
 * Spaces are dropped, so the value comes out as "901234567"; send it with toApiPhone().
 */
export function phoneRule(t: Translator) {
  return Joi.string()
    .allow("")
    .replace(/\D/g, "")
    .pattern(new RegExp(`^\\d{${UZ_PHONE_DIGITS}}$`))
    .messages({
      "string.pattern.base": t("shared.personFields.phoneDigits", { uzPhoneDigits: UZ_PHONE_DIGITS }),
    });
}
