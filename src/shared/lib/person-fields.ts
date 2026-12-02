import Joi from "joi";
import { UZ_PHONE_DIGITS } from "./phone";

/** Backend limit for `fullName` on employees (handoff §6, CreateUserDto). */
export const FULL_NAME_MAX_LENGTH = 150;

/** Required full name: trimmed, at most 150 characters. */
export function fullNameRule() {
  return Joi.string()
    .trim()
    .max(FULL_NAME_MAX_LENGTH)
    .required()
    .messages({
      "string.empty": "F.I.Sh. ni kiriting",
      "any.required": "F.I.Sh. ni kiriting",
      "string.max": `F.I.Sh. ${FULL_NAME_MAX_LENGTH} belgidan oshmasligi kerak`,
    });
}

/**
 * Optional Uzbek phone: the 9 digits after the fixed "+998" (see shared/lib/phone.ts).
 * Spaces are dropped, so the value comes out as "901234567"; send it with toApiPhone().
 */
export function phoneRule() {
  return Joi.string()
    .allow("")
    .replace(/\D/g, "")
    .pattern(new RegExp(`^\\d{${UZ_PHONE_DIGITS}}$`))
    .messages({
      "string.pattern.base": `Telefon raqami ${UZ_PHONE_DIGITS} ta raqamdan iborat boʻlishi kerak`,
    });
}
