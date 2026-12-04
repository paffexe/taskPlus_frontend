import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT as NETWORK_ERROR,
  SERVER_ERROR_TEXT as SERVER_ERROR,
  TOO_MANY_REQUESTS_TEXT as TOO_MANY_REQUESTS,
} from "@/shared/api";
import type { ServiceFormValues } from "./service-form";

const PRICE_RANGE = "Narx 1 dan 999 999 999 999 999 gacha butun son boʻlsin";

/** Exact English messages (handoff §9) → Uzbek. */
const messages: Record<string, string> = {
  "categoryId must be an active category":
    "Bu kategoriya arxivda yoki oʻchirilgan. Boshqasini tanlang.",
  "defaultPrice and currency must be sent together": "Narx va valyutani birga kiriting.",
  "Restore the service first": "Xizmat arxivda: avval uni arxivdan tiklang.",
  "Service is already archived": "Xizmat allaqachon arxivda.",
  "Service is not archived": "Xizmat arxivda emas.",
  "Restore the category first": "Kategoriyasi arxivda: avval kategoriyani tiklang.",
  "Only archived services can be deleted permanently":
    "Faqat arxivdagi xizmatni butunlay oʻchirish mumkin.",
  "Service is still used by other records":
    "Bu xizmat buyurtmalarda ishlatilgan: uni faqat arxivda saqlash mumkin.",
  "Service not found": "Xizmat topilmadi. Ehtimol, u oʻchirilgan.",
};

/** Which form field a message is about. */
const messageFields: Record<string, keyof ServiceFormValues> = {
  "categoryId must be an active category": "categoryId",
  "defaultPrice and currency must be sent together": "price",
};

function commonError(error: ApiError): string {
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return SERVER_ERROR;
}

/** Archive, restore and delete errors. */
export function getServiceActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  const known = messages[error.message];
  if (known) return known;
  if (error.status === 409) return "Tiklab boʻlmadi: katalogda shu nomli xizmat endi bor.";
  if (error.status === 404) return messages["Service not found"];
  if (error.status === 400) return "Maʼlumotlar notoʻgʻri. Qayta urinib koʻring.";
  return commonError(error);
}

export type ServiceFormError = { field?: keyof ServiceFormValues; message: string };

/** Errors from POST /services and PATCH /services/:id. */
export function getServiceFormError(error: unknown): ServiceFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };
  const known = messages[error.message];
  if (known) return { field: messageFields[error.message], message: known };
  if (error.status === 409) {
    return { field: "name", message: "Katalogda shu nomli xizmat allaqachon bor" };
  }
  if (error.status === 400) {
    for (const text of error.messages) {
      if (text.startsWith("name")) return { field: "name", message: "Nomini tekshiring" };
      if (text.startsWith("description")) {
        return { field: "description", message: "Tavsifni tekshiring" };
      }
      if (text.startsWith("defaultPrice")) return { field: "price", message: PRICE_RANGE };
      if (text.startsWith("currency")) {
        return { field: "price", message: "Valyuta UZS yoki USD boʻlsin" };
      }
      if (text.startsWith("categoryId")) {
        return { field: "categoryId", message: "Kategoriyani tanlang" };
      }
    }
    return { message: "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring." };
  }
  if (error.status === 404) return { message: messages["Service not found"] };
  return { message: commonError(error) };
}
