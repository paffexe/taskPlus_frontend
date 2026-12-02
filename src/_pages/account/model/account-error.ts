import { ApiError } from "@/shared/api";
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
  // Weak password (zxcvbn on the backend) — the only messages it can produce.
  "Password is too weak": {
    field: "newPassword",
    message: "Parol juda oddiy. Uzunroq va murakkabroq parol tanlang",
  },
  "Password is too weak: it is a commonly used password": {
    field: "newPassword",
    message: "Parol juda oddiy: bu keng tarqalgan parol",
  },
  "Password is too weak: it is similar to a commonly used password": {
    field: "newPassword",
    message: "Parol juda oddiy: keng tarqalgan parolga oʻxshaydi",
  },
  "Password is too weak: it contains the name or username": {
    field: "newPassword",
    message: "Parol juda oddiy: unda ismingiz yoki loginingiz bor",
  },
  "Password is too weak: it uses a keyboard pattern": {
    field: "newPassword",
    message: "Parol juda oddiy: klaviaturadagi ketma-ket tugmalardan iborat (masalan, qwerty)",
  },
  "Password is too weak: it repeats characters or patterns": {
    field: "newPassword",
    message: "Parol juda oddiy: belgilar yoki qismlar takrorlanadi",
  },
  "Password is too weak: it uses a sequence like abc or 123": {
    field: "newPassword",
    message: "Parol juda oddiy: abc yoki 123 kabi ketma-ketlik bor",
  },
  "Password is too weak: it contains a date or year": {
    field: "newPassword",
    message: "Parol juda oddiy: unda sana yoki yil bor",
  },
  "Password is too weak: it is a single word or name": {
    field: "newPassword",
    message: "Parol juda oddiy: bitta soʻz yoki ismdan iborat",
  },
};

/** Uzbek text for one of the backend's "Password is too weak…" messages. */
export function translateWeakPasswordMessage(message: string): string {
  return (credentialsMessages[message] ?? credentialsMessages["Password is too weak"]).message;
}

/** Errors from PUT /users/me/credentials (handoff §6). */
export function getCredentialsError(error: unknown): CredentialsError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };
  const known = credentialsMessages[error.message];
  if (known) return known;
  if (error.status === 409) return credentialsMessages["username is already taken"];
  if (error.status === 429) return { message: TOO_MANY_REQUESTS };
  if (error.status === 400) return { message: INVALID_DATA };
  return { message: SERVER_ERROR };
}
