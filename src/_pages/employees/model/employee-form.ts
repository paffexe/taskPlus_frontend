import Joi from "joi";
import { fullNameRule, phoneRule } from "@/shared/lib/person-fields";
import { fromApiPhone, toApiPhone } from "@/shared/lib/phone";
import type { CreateUserDto } from "../api/create-user";
import type { UpdateUserDto } from "../api/update-user";
import type { UserCardDto } from "../api/users";

/** Employee profile form (new employee and card); every value is a string as typed (empty = not filled in). */
export type EmployeeFormValues = {
  fullName: string;
  phone: string;
  telegramId: string;
  department: string;
  position: string;
  hiredAt: string;
  defaultSharePercent: string;
};

export const emptyEmployeeFormValues: EmployeeFormValues = {
  fullName: "",
  phone: "",
  telegramId: "",
  department: "",
  position: "",
  hiredAt: "",
  defaultSharePercent: "",
};

export const TEXT_MAX_LENGTH = 100;
/** Telegram ids are positive BIGINTs on the backend: at most 19 digits. */
export const TELEGRAM_ID_MAX_DIGITS = 19;
const MAX_BIGINT = BigInt("9223372036854775807");

const optionalText = (label: string) =>
  Joi.string()
    .allow("")
    .trim()
    .max(TEXT_MAX_LENGTH)
    .messages({ "string.max": `${label} ${TEXT_MAX_LENGTH} belgidan oshmasligi kerak` });

export const employeeFormSchema = Joi.object<EmployeeFormValues>({
  fullName: fullNameRule(),
  phone: phoneRule(),
  telegramId: Joi.string()
    .allow("")
    .trim()
    .pattern(/^[1-9]\d{0,18}$/)
    .custom((value: string, helpers) =>
      BigInt(value) > MAX_BIGINT ? helpers.error("string.pattern.base") : value,
    )
    .messages({ "string.pattern.base": "Telegram ID faqat raqamlardan iborat boʻladi" }),
  department: optionalText("Boʻlim"),
  position: optionalText("Lavozim"),
  // <input type="date"> gives YYYY-MM-DD; check the day exists (no 2026-02-30).
  hiredAt: Joi.string()
    .allow("")
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .custom((value: string, helpers) =>
      new Date(`${value}T00:00:00Z`).toISOString().startsWith(value)
        ? value
        : helpers.error("string.pattern.base"),
    )
    .messages({ "string.pattern.base": "Sanani toʻgʻri kiriting" }),
  // 0–100 with at most 2 decimals; a comma is accepted as the decimal separator.
  defaultSharePercent: Joi.string()
    .allow("")
    .trim()
    .replace(",", ".")
    .pattern(/^\d{1,3}(\.\d{1,2})?$/)
    .custom((value: string, helpers) => (Number(value) > 100 ? helpers.error("number.max") : value))
    .messages({
      "string.pattern.base": "Foizni raqamda kiriting, masalan 30 yoki 12.5",
      "number.max": "Foiz 100 dan oshmasligi kerak",
    }),
});

/** Values are already normalized by the schema; empty fields are left out of the request. */
export function toCreateUserDto(values: EmployeeFormValues): CreateUserDto {
  const dto: CreateUserDto = { fullName: values.fullName };
  const phone = toApiPhone(values.phone);
  if (phone) dto.phone = phone;
  if (values.telegramId) dto.telegramId = values.telegramId;
  if (values.department) dto.department = values.department;
  if (values.position) dto.position = values.position;
  if (values.hiredAt) dto.hiredAt = values.hiredAt;
  if (values.defaultSharePercent) dto.defaultSharePercent = Number(values.defaultSharePercent);
  return dto;
}

/** Card → form values for editing. */
export function toEmployeeFormValues(card: UserCardDto): EmployeeFormValues {
  return {
    fullName: card.fullName,
    phone: fromApiPhone(card.phone),
    telegramId: card.telegramId ?? "",
    department: card.department ?? "",
    position: card.position ?? "",
    hiredAt: card.hiredAt ?? "",
    defaultSharePercent: card.defaultSharePercent ?? "",
  };
}

/**
 * PATCH body with only the fields the user changed (so the audit log shows just those);
 * a field emptied by the user is sent as `null`, which clears it.
 */
export function toUpdateUserDto(
  values: EmployeeFormValues,
  changed: Partial<Record<keyof EmployeeFormValues, boolean | undefined>>,
): UpdateUserDto {
  const dto: UpdateUserDto = {};
  if (changed.fullName) dto.fullName = values.fullName;
  if (changed.phone) dto.phone = toApiPhone(values.phone);
  if (changed.telegramId) dto.telegramId = values.telegramId || null;
  if (changed.department) dto.department = values.department || null;
  if (changed.position) dto.position = values.position || null;
  if (changed.hiredAt) dto.hiredAt = values.hiredAt || null;
  if (changed.defaultSharePercent) {
    dto.defaultSharePercent = values.defaultSharePercent ? Number(values.defaultSharePercent) : null;
  }
  return dto;
}
