import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";
import {
  isWeakPasswordMessage,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import type { LoginFormValues } from "./login-form";

/** Messages of PUT and DELETE /users/:id/credentials (handoff §6), by their exact English text. */
const actionMessages: Record<string, string> = {
  "You do not have permission to do this": FORBIDDEN_TEXT,
  "You can't change a user who has more access than you":
    "Sizdan koʻproq ruxsatga ega xodimning loginini oʻzgartira olmaysiz.",
  "Use your profile to change your own login":
    "Oʻz loginingizni “Mening hisobim” sahifasida oʻzgartirasiz.",
  "You can't remove your own login": "Oʻz loginingizni olib tashlay olmaysiz.",
  "Employee has no web login": "Xodimda saytga kirish logini yoʻq.",
  "The last super admin with a login can't lose it":
    "Loginli yagona super admindan loginni olib boʻlmaydi.",
  "Restore the employee first": "Avval xodimni arxivdan tiklang.",
  "Restore the employee before editing": "Avval xodimni arxivdan tiklang.",
  "Employee not found": "Xodim topilmadi. Ehtimol, u oʻchirilgan.",
};

/** Errors from removing a login (and anything the form can't put on a field). */
export function getLoginActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = actionMessages[error.message];
  if (known) return known;
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 404) return actionMessages["Employee not found"];
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}

/** A translated error from PUT /users/:id/credentials, on its field when it names one. */
export type LoginFormError = {
  field?: Exclude<keyof LoginFormValues, "confirmPassword">;
  message: string;
};

/** Errors from setting an employee's web login. */
export function getLoginFormError(error: unknown): LoginFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR_TEXT };
  const message = error.message;
  if (message === "username is already taken") {
    return { field: "username", message: "Bu login band. Boshqasini tanlang" };
  }
  if (message === "Username is not allowed" || message.startsWith("username must")) {
    return { field: "username", message: "Faqat lotin harflari, raqamlar va . _ - belgilari (3–50)" };
  }
  if (isWeakPasswordMessage(message)) {
    return { field: "password", message: translateWeakPasswordMessage(message) };
  }
  if (message.startsWith("password must")) {
    return { field: "password", message: "Parol 8 belgidan qisqa yoki juda uzun" };
  }
  return { message: getLoginActionError(error) };
}
