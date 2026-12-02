import Joi from "joi";
import type { CurrentUserDto } from "@/shared/api";
import { formatPhone } from "../lib/format-phone";

/** Fields an employee may change on their own card. Role, department etc. are admin-only. */
export type ProfileFormValues = {
  fullName: string;
  phone: string;
};

export function toProfileFormValues(user: CurrentUserDto): ProfileFormValues {
  return { fullName: user.fullName, phone: formatPhone(user.phone) };
}

export const profileFormSchema = Joi.object<ProfileFormValues>({
  fullName: Joi.string().trim().min(3).max(100).required().messages({
    "string.empty": "F.I.Sh. ni kiriting",
    "any.required": "F.I.Sh. ni kiriting",
    "string.min": "F.I.Sh. kamida 3 ta belgidan iborat boʻlishi kerak",
    "string.max": "F.I.Sh. 100 belgidan oshmasligi kerak",
  }),
  // Spaces, dashes and brackets are stripped, so "+998 90 123-45-67" is sent as "+998901234567".
  phone: Joi.string()
    .trim()
    .replace(/[\s()-]/g, "")
    .pattern(/^\+998\d{9}$/)
    .required()
    .messages({
      "string.empty": "Telefon raqamini kiriting",
      "any.required": "Telefon raqamini kiriting",
      "string.pattern.base": "Telefon raqami +998 XX XXX XX XX koʻrinishida boʻlishi kerak",
    }),
});
