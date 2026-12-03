import Joi from "joi";
import { getRoleDescription, getRoleLabel } from "@/shared/auth";
import type { RoleDto } from "@/shared/api";
import type { CreateRoleDto, UpdateRoleDto } from "../api/roles";

/** Backend limits (CreateRoleDto, handoff §6). */
export const ROLE_KEY_MAX_LENGTH = 50;
export const ROLE_NAME_MAX_LENGTH = 100;
export const ROLE_DESCRIPTION_MAX_LENGTH = 500;
const ROLE_KEY_PATTERN = /^[a-z][a-z0-9_]{1,49}$/;

/** Name, key and description as typed; permissions are kept apart, as a set. */
export type RoleFormValues = { name: string; key: string; description: string };

export const emptyRoleFormValues: RoleFormValues = { name: "", key: "", description: "" };

export const roleFormSchema = Joi.object<RoleFormValues>({
  name: Joi.string()
    .trim()
    .max(ROLE_NAME_MAX_LENGTH)
    .required()
    .messages({
      "string.empty": "Rol nomini kiriting",
      "any.required": "Rol nomini kiriting",
      "string.max": `Nom ${ROLE_NAME_MAX_LENGTH} belgidan oshmasligi kerak`,
    }),
  // Not editable after creation; an existing role's key is valid already.
  key: Joi.string()
    .pattern(ROLE_KEY_PATTERN)
    .required()
    .messages({
      "string.empty": "Kalitni kiriting",
      "any.required": "Kalitni kiriting",
      "string.pattern.base":
        "2–50 belgi: kichik lotin harflari, raqamlar va _ ; harf bilan boshlanadi",
    }),
  description: Joi.string()
    .allow("")
    .trim()
    .max(ROLE_DESCRIPTION_MAX_LENGTH)
    .messages({ "string.max": `Tavsif ${ROLE_DESCRIPTION_MAX_LENGTH} belgidan oshmasligi kerak` }),
});

/**
 * A key made from the name while the admin has not typed one: "Bosh hisobchi" → "bosh_hisobchi".
 * Uzbek letters lose their marks (oʻ → o); "" when nothing usable is left.
 */
export function suggestRoleKey(name: string): string {
  const key = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ʻʼ'`‘’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^[^a-z]+/, "")
    .slice(0, ROLE_KEY_MAX_LENGTH)
    .replace(/_+$/, "");
  return key.length >= 2 ? key : "";
}

export function toCreateRoleDto(values: RoleFormValues, permissionKeys: Iterable<string>): CreateRoleDto {
  return {
    key: values.key,
    name: values.name,
    description: values.description || null,
    permissionKeys: [...permissionKeys].sort(),
  };
}

/** The form shows what the list shows: Uzbek text for unrenamed system roles. */
export function toRoleFormValues(role: RoleDto): RoleFormValues {
  return {
    name: getRoleLabel(role.key, role.name),
    key: role.key,
    description: getRoleDescription(role.key, role.description) ?? "",
  };
}

/** PATCH body with the fields the admin changed, or undefined when there are none. */
export function toUpdateRoleDto(
  values: RoleFormValues,
  changed: Partial<Record<keyof RoleFormValues, boolean | undefined>>,
): UpdateRoleDto | undefined {
  const dto: UpdateRoleDto = {};
  if (changed.name) dto.name = values.name;
  if (changed.description) dto.description = values.description || null;
  return Object.keys(dto).length ? dto : undefined;
}
