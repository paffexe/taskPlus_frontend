import Joi from "joi";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, passwordByteLength } from "./password-strength";

/** Backend login name rule: 3–50 of a-z, 0-9, ".", "_", "-"; stored lowercase. */
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 50;

/** Required login name, trimmed and lowercased like the backend stores it. */
export function usernameRule() {
  return Joi.string()
    .trim()
    .lowercase()
    .min(USERNAME_MIN_LENGTH)
    .max(USERNAME_MAX_LENGTH)
    .pattern(/^[a-z0-9._-]+$/)
    .required()
    .messages({
      "string.empty": "Loginni kiriting",
      "any.required": "Loginni kiriting",
      "string.min": `Login kamida ${USERNAME_MIN_LENGTH} ta belgidan iborat boʻlishi kerak`,
      "string.max": `Login ${USERNAME_MAX_LENGTH} belgidan oshmasligi kerak`,
      "string.pattern.base": "Faqat lotin harflari, raqamlar va . _ - belgilari",
    });
}

/**
 * A new password: at least 8 characters and at most 72 bytes. Strength (zxcvbn) is checked
 * separately, with the checker from password-strength.ts. Add `.required()` or `.allow("")`.
 */
export function newPasswordRule() {
  return Joi.string()
    .min(PASSWORD_MIN_LENGTH)
    .custom((value: string, helpers) =>
      passwordByteLength(value) > PASSWORD_MAX_BYTES ? helpers.error("string.maxBytes") : value,
    )
    .messages({
      "string.empty": "Yangi parolni kiriting",
      "any.required": "Yangi parolni kiriting",
      "string.min": `Parol kamida ${PASSWORD_MIN_LENGTH} ta belgidan iborat boʻlishi kerak`,
      "string.maxBytes": "Parol juda uzun",
    });
}
