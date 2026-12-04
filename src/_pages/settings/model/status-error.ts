import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";

/** Exact English messages (handoff §8) → Uzbek. */
const messages: Record<string, string> = {
  "Choose another default status instead":
    "Standart statusni olib boʻlmaydi: boshqasini standart qiling.",
  "Choose another default status first": "Avval boshqa statusni standart qiling.",
  "Move the projects to another status first":
    "Bu statusda loyihalar bor: avval ularni boshqa statusga oʻtkazing.",
  "Restore the status first": "Avval statusni arxivdan tiklang.",
  "Status is already archived": "Status allaqachon arxivda.",
  "Status is not archived": "Status arxivda emas.",
  "ids must list every active status once":
    "Statuslar roʻyxati oʻzgargan. Sahifani yangilab, qayta urinib koʻring.",
  "Status not found": "Status topilmadi. Ehtimol, u oʻchirilgan.",
  "name is already taken": "Shu nomli status allaqachon bor.",
};

export function getStatusError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = messages[error.message];
  if (known) return known;
  if (error.status === 400 && error.messages.some((text) => text.startsWith("name"))) {
    return "Nomi 1–50 belgi boʻlsin.";
  }
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}

/** Backend limit. */
export const STATUS_NAME_MAX_LENGTH = 50;
