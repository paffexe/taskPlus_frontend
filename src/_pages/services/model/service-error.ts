import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { ServiceFormValues } from "./service-form";
import type { Translator } from "@/shared/i18n";

const PRICE_RANGE = (t: Translator) => t("services.serviceError.priceRange");

/** Exact English messages (handoff §9) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "categoryId must be an active category":
    t("services.serviceError.buKategoriyaArxivdaYoki"),
  "defaultPrice and currency must be sent together": t("services.serviceError.narxVaValyutaniBirga"),
  "Restore the service first": t("services.serviceError.xizmatArxivdaAvvalUni"),
  "Service is already archived": t("services.serviceError.xizmatAllaqachonArxivda"),
  "Service is not archived": t("services.serviceError.xizmatArxivdaEmas"),
  "Restore the category first": t("services.serviceError.kategoriyasiArxivdaAvvalKategoriyani"),
  "Only archived services can be deleted permanently":
    t("services.serviceError.faqatArxivdagiXizmatniButunlay"),
  "Service is still used by other records":
    t("services.serviceError.buXizmatBuyurtmalardaIshlatilgan"),
  "Service not found": t("services.serviceError.xizmatTopilmadiEhtimolU"),
});

/** Which form field a message is about. */
const messageFields: Record<string, keyof ServiceFormValues> = {
  "categoryId must be an active category": "categoryId",
  "defaultPrice and currency must be sent together": "price",
};

function commonError(t: Translator, error: ApiError): string {
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Archive, restore and delete errors. */
export function getServiceActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  if (error.status === 409) return t("services.serviceError.tiklabBolmadiKatalogdaShu");
  // i18n-ignore
  if (error.status === 404) return messages(t)["Service not found"];
  if (error.status === 400) return t("services.serviceError.malumotlarNotogriQaytaUrinib");
  return commonError(t, error);
}

export type ServiceFormError = { field?: keyof ServiceFormValues; message: string };

/** Errors from POST /services and PATCH /services/:id. */
export function getServiceFormError(t: Translator, error: unknown): ServiceFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };
  const known = messages(t)[error.message];
  if (known) return { field: messageFields[error.message], message: known };
  if (error.status === 409) {
    return { field: "name", message: t("services.serviceError.katalogdaShuNomliXizmat") };
  }
  if (error.status === 400) {
    for (const text of error.messages) {
      if (text.startsWith("name")) return { field: "name", message: t("common.checkName") };
      if (text.startsWith("description")) {
        return { field: "description", message: t("common.checkDescription") };
      }
      if (text.startsWith("defaultPrice")) return { field: "price", message: PRICE_RANGE(t) };
      if (text.startsWith("currency")) {
        return { field: "price", message: t("services.serviceError.valyutaUzsYokiUsd") };
      }
      if (text.startsWith("categoryId")) {
        return { field: "categoryId", message: t("services.serviceError.kategoriyaniTanlang") };
      }
    }
    return { message: t("services.serviceError.malumotlarNotogriMaydonlarniTekshiring") };
  }
  // i18n-ignore
  if (error.status === 404) return { message: messages(t)["Service not found"] };
  return { message: commonError(t, error) };
}
