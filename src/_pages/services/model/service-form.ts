import Joi from "joi";
import type { ServiceCard } from "@/entities/service";
import { CURRENCIES, MONEY_PATTERN, type Currency } from "@/shared/lib/money";
import type { CreateServiceDto, UpdateServiceDto } from "../api/service-mutations";
import type { Translator } from "@/shared/i18n";

/** Backend limits (handoff §9). */
export const SERVICE_NAME_MAX_LENGTH = 200;
export const SERVICE_DESCRIPTION_MAX_LENGTH = 2000;

export type ServiceFormValues = {
  categoryId: number | null;
  name: string;
  description: string;
  /** Digits only; "" = no default price (agreed per order). */
  price: string;
  currency: Currency;
};

export function createServiceFormSchema(t: Translator) {
  return Joi.object<ServiceFormValues>({
    categoryId: Joi.number().required().messages({
      "any.required": t("services.serviceForm.kategoriyaniTanlang"),
      "number.base": t("services.serviceForm.kategoriyaniTanlang"),
    }),
    name: Joi.string()
      .trim()
      .replace(/\s+/g, " ")
      .max(SERVICE_NAME_MAX_LENGTH)
      .required()
      .messages({
        "string.empty": t("services.serviceForm.nominiKiriting"),
        "any.required": t("services.serviceForm.nominiKiriting"),
        "string.max": t("services.serviceForm.nomiBelgidanOshmasin", { serviceNameMaxLength: SERVICE_NAME_MAX_LENGTH }),
      }),
    description: Joi.string()
      .allow("")
      .trim()
      .max(SERVICE_DESCRIPTION_MAX_LENGTH)
      .messages({ "string.max": t("services.serviceForm.tavsifBelgidanOshmasin", { serviceDescriptionMaxLength: SERVICE_DESCRIPTION_MAX_LENGTH }) }),
    price: Joi.string()
      .allow("")
      .pattern(MONEY_PATTERN)
      .messages({ "string.pattern.base": t("services.serviceForm.priceRange") }),
    currency: Joi.string().valid(...CURRENCIES).required(),
  });
}

/** `categoryId`: the category filtered in the list, to start with. */
export function newServiceFormValues(categoryId: number | null = null): ServiceFormValues {
  return { categoryId, name: "", description: "", price: "", currency: "UZS" };
}

export function toServiceFormValues(service: ServiceCard): ServiceFormValues {
  return {
    categoryId: service.category.id,
    name: service.name,
    description: service.description ?? "",
    price: service.defaultPrice ?? "",
    currency: service.currency ?? "UZS",
  };
}

export function toCreateServiceDto(values: ServiceFormValues): CreateServiceDto {
  const dto: CreateServiceDto = { categoryId: values.categoryId!, name: values.name };
  if (values.description) dto.description = values.description;
  if (values.price) {
    dto.defaultPrice = values.price;
    dto.currency = values.currency;
  }
  return dto;
}

/** Only what changed, so the audit log shows just that. The price goes with its currency. */
export function toUpdateServiceDto(values: ServiceFormValues, service: ServiceCard): UpdateServiceDto {
  const dto: UpdateServiceDto = {};
  if (values.categoryId && values.categoryId !== service.category.id) {
    dto.categoryId = values.categoryId;
  }
  if (values.name !== service.name) dto.name = values.name;
  const description = values.description || null;
  if (description !== service.description) dto.description = description;
  const price = values.price || null;
  const currency = price ? values.currency : null;
  if (price !== service.defaultPrice || currency !== service.currency) {
    dto.defaultPrice = price;
    dto.currency = currency;
  }
  return dto;
}
