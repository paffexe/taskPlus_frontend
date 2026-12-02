import { ApiError } from "@/shared/api";
import {
  isWeakPasswordMessage,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import type { CredentialsFormValues } from "./credentials-form";

const NETWORK_ERROR = "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring.";
const SERVER_ERROR = "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring.";
const TOO_MANY_REQUESTS = "Urinishlar soni juda koʻp. Bir daqiqadan soʻng qayta urinib koʻring.";
const INVALID_DATA = "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring.";

/** Errors from GET/PATCH /users/:id (handoff §6). */
export function getProfileErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  if (error.status === 409) return "Bu telefon raqami boshqa xodimga biriktirilgan.";
  if (error.status === 403) return "Bu maʼlumotlarni oʻzgartirishga ruxsatingiz yoʻq.";
  if (error.status === 400) return INVALID_DATA;
  return SERVER_ERROR;
}

type CredentialsField = Exclude<keyof CredentialsFormValues, "confirmPassword">;

/** A translated error, attached to a field when the backend message names one. */
export type CredentialsError = { field?: CredentialsField; message: string };

/**
 * Backend messages for PUT /users/me/credentials, keyed by their exact English text
 * (backend `front/FRONTEND_HANDOFF.md` §6 and `users/user-access.service.ts`).
 */
const credentialsMessages: Record<string, CredentialsError> = {
  "Current password is incorrect": { field: "currentPassword", message: "Joriy parol notoʻgʻri" },
  "username is already taken": { field: "username", message: "Bu login band. Boshqasini tanlang" },
  "Username is not allowed": { field: "username", message: "Bu loginni ishlatib boʻlmaydi" },
  "You don't have a web login": { message: "Sizda saytga kirish uchun login yoʻq." },
  "At least one of username or newPassword is required": {
    message: "Yangi login yoki yangi parol kiriting.",
  },
};

/** Errors from PUT /users/me/credentials (handoff §6). */
export function getCredentialsError(error: unknown): CredentialsError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };
  const known = credentialsMessages[error.message];
  if (known) return known;
  if (isWeakPasswordMessage(error.message)) {
    return { field: "newPassword", message: translateWeakPasswordMessage(error.message) };
  }
  if (error.status === 409) return credentialsMessages["username is already taken"];
  if (error.status === 429) return { message: TOO_MANY_REQUESTS };
  if (error.status === 400) return { message: INVALID_DATA };
  return { message: SERVER_ERROR };
}
