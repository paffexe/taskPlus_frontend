import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT as NETWORK_ERROR,
  SERVER_ERROR_TEXT as SERVER_ERROR,
  TOO_MANY_REQUESTS_TEXT as TOO_MANY_REQUESTS,
} from "@/shared/api";
import type { ProjectFormValues } from "./project-form";

const MANAGER_CANT =
  "Bu xodim menejer boʻla olmaydi: u ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.";

/** Exact English messages (handoff §8) → Uzbek. */
const messages: Record<string, string> = {
  "Client not found": "Mijoz topilmadi yoki oʻchirilgan. Boshqasini tanlang.",
  "Restore the client first": "Mijoz arxivda: avval mijozni arxivdan tiklang.",
  "managerId is required: the client has no active manager":
    "Mijozning faol menejeri yoʻq: masʼul menejerni tanlang.",
  "managerId must be an active manager or head": MANAGER_CANT,
  "toManagerId must be an active manager or head":
    "Yangi menejer ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.",
  "fromManagerId and toManagerId must differ": "Loyihalar allaqachon shu menejerda.",
  "statusId must be an active status": "Bu status arxivda yoki oʻchirilgan. Boshqasini tanlang.",
  "Restore the project first": "Avval loyihani arxivdan tiklang.",
  "Project is already archived": "Loyiha allaqachon arxivda.",
  "Project is not archived": "Loyiha arxivda emas.",
  "Only archived projects can be deleted permanently":
    "Faqat arxivdagi loyihani butunlay oʻchirish mumkin.",
  "Project not found": "Loyiha topilmadi. Ehtimol, u oʻchirilgan.",
  "Project is still used by other records":
    "Loyihaning buyurtmalari yoki oʻzgartirish soʻrovlari bor (arxivdagilari ham): avval ularni butunlay oʻchiring.",
  "Status not found": "Status topilmadi. Ehtimol, u oʻchirilgan.",
};

/** Which form field a message is about. */
const messageFields: Record<string, keyof ProjectFormValues> = {
  "Client not found": "client",
  "Restore the client first": "client",
  "managerId is required: the client has no active manager": "manager",
  "managerId must be an active manager or head": "manager",
  "statusId must be an active status": "statusId",
};

function commonError(error: ApiError): string {
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return SERVER_ERROR;
}

/** Archive, restore, delete, manager change and reassign errors. */
export function getProjectActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  const known = messages[error.message];
  if (known) return known;
  if (error.status === 409) return "Tiklab boʻlmadi: shu mijozda bu nomli loyiha endi bor.";
  if (error.status === 404) return messages["Project not found"];
  if (error.status === 400) {
    if (error.messages.some((text) => text.startsWith("reason"))) {
      return "Sabab 500 belgidan oshmasin.";
    }
    return "Maʼlumotlar notoʻgʻri. Qayta urinib koʻring.";
  }
  return commonError(error);
}

export type ProjectFormError = { field?: keyof ProjectFormValues; message: string };

/** Errors from POST /projects and PATCH /projects/:id. */
export function getProjectFormError(error: unknown): ProjectFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };
  const known = messages[error.message];
  if (known) return { field: messageFields[error.message], message: known };
  if (error.status === 409) {
    return { field: "name", message: "Bu mijozda shu nomli loyiha allaqachon bor" };
  }
  if (error.status === 400) {
    for (const text of error.messages) {
      if (text.startsWith("name")) return { field: "name", message: "Nomini tekshiring" };
      if (text.startsWith("description")) {
        return { field: "description", message: "Tavsifni tekshiring" };
      }
    }
    return { message: "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring." };
  }
  if (error.status === 404) return { message: messages["Project not found"] };
  return { message: commonError(error) };
}
