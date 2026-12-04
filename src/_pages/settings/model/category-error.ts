import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";

/** Exact English messages (handoff §9) → Uzbek. */
const messages: Record<string, string> = {
  "Move the services to another category first":
    "Bu kategoriyada xizmatlar bor: avval ularni boshqa kategoriyaga oʻtkazing yoki arxivlang.",
  "Restore the category first": "Avval kategoriyani arxivdan tiklang.",
  "Category is already archived": "Kategoriya allaqachon arxivda.",
  "Category is not archived": "Kategoriya arxivda emas.",
  "Only archived categories can be deleted permanently":
    "Faqat arxivdagi kategoriyani butunlay oʻchirish mumkin.",
  "Category is still used by other records":
    "Bu kategoriyada xizmatlar bor (arxivdagilari ham): uni butunlay oʻchirib boʻlmaydi.",
  "Category not found": "Kategoriya topilmadi. Ehtimol, u oʻchirilgan.",
  "name is already taken": "Shu nomli kategoriya allaqachon bor.",
};

export function getCategoryError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = messages[error.message];
  if (known) return known;
  if (error.status === 400 && error.messages.some((text) => text.startsWith("name"))) {
    return `Nomi 1–${CATEGORY_NAME_MAX_LENGTH} belgi boʻlsin.`;
  }
  if (error.status === 404) return messages["Category not found"];
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}

/** Backend limit. */
export const CATEGORY_NAME_MAX_LENGTH = 100;
