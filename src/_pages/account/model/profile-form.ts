import Joi from "joi";
import type { ProfileDto, UpdateProfileDto } from "../api/profile";

/** Fields an employee may change on their own card. Department, position etc. stay admin-only. */
export type ProfileFormValues = {
  fullName: string;
  phone: string;
};

export function toProfileFormValues(profile: ProfileDto): ProfileFormValues {
  return { fullName: profile.fullName, phone: profile.phone ?? "" };
}

/** Values have already been normalized by the schema (trimmed, separators removed). */
export function toUpdateProfileDto(values: ProfileFormValues): UpdateProfileDto {
  return { fullName: values.fullName, phone: values.phone || null };
}

export const profileFormSchema = Joi.object<ProfileFormValues>({
  fullName: Joi.string().trim().max(100).required().messages({
    "string.empty": "F.I.Sh. ni kiriting",
    "any.required": "F.I.Sh. ni kiriting",
    "string.max": "F.I.Sh. 100 belgidan oshmasligi kerak",
  }),
  // Backend rule: 7–15 digits with an optional leading "+". Spaces, dashes and brackets are
  // stripped, so "+998 90 123-45-67" is sent as "+998901234567". Empty clears the phone.
  phone: Joi.string()
    .allow("")
    .trim()
    .replace(/[\s()-]/g, "")
    .pattern(/^\+?\d{7,15}$/)
    .messages({
      "string.pattern.base": "Telefon raqami 7–15 ta raqamdan iborat boʻlishi kerak",
    }),
});
