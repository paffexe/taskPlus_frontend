import Joi from "joi";
import { fullNameRule, phoneRule } from "@/shared/lib/person-fields";
import { fromApiPhone, toApiPhone } from "@/shared/lib/phone";
import type { ProfileDto, UpdateProfileDto } from "../api/profile";

/** Fields an employee may change on their own card. Department, position etc. stay admin-only. */
export type ProfileFormValues = {
  fullName: string;
  phone: string;
};

export function toProfileFormValues(profile: ProfileDto): ProfileFormValues {
  return { fullName: profile.fullName, phone: fromApiPhone(profile.phone) };
}

/** Values have already been normalized by the schema (trimmed, separators removed). */
export function toUpdateProfileDto(values: ProfileFormValues): UpdateProfileDto {
  return { fullName: values.fullName, phone: toApiPhone(values.phone) };
}

export const profileFormSchema = Joi.object<ProfileFormValues>({
  fullName: fullNameRule(),
  phone: phoneRule(),
});
