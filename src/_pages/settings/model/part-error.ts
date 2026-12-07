import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";

/** Exact English messages (handoff §10, order parts) → Uzbek. */
const messages: Record<string, string> = {
  "Restore the part first": "Avval qismni arxivdan tiklang.",
  "Part is already archived": "Qism allaqachon arxivda.",
  "Part is not archived": "Qism arxivda emas.",
  "Only archived parts can be deleted permanently":
    "Faqat arxivdagi qismni butunlay oʻchirish mumkin.",
  "Part is still used by other records":
    "Bu qism kimgadir berilgan (hozir yoki oldin): uni butunlay oʻchirib boʻlmaydi.",
  "Part not found": "Qism topilmadi. Ehtimol, u oʻchirilgan.",
  "name is already taken": "Shu nomli qism allaqachon bor.",
};

export function getPartError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = messages[error.message];
  if (known) return known;
  if (error.status === 400 && error.messages.some((text) => text.startsWith("name"))) {
    return `Nomi 1–${PART_NAME_MAX_LENGTH} belgi boʻlsin.`;
  }
  if (error.status === 404) return messages["Part not found"];
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}

/** Backend limit. */
export const PART_NAME_MAX_LENGTH = 50;
