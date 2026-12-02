import { ApiError } from "@/shared/api";
import {
  isWeakPasswordMessage,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import type { EmployeeFormValues } from "./employee-form";
import type { LoginFormValues } from "./login-form";

const NETWORK_ERROR = "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring.";
const SERVER_ERROR = "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring.";
const TOO_MANY_REQUESTS = "Urinishlar soni juda koʻp. Bir daqiqadan soʻng qayta urinib koʻring.";

type EmployeeField = keyof EmployeeFormValues;

/** A translated error, attached to a field when the backend names one. */
export type EmployeeFormError = { field?: EmployeeField; message: string };

/** 409 `"<field> is already taken"` (handoff §6). */
const conflicts: Record<string, EmployeeFormError> = {
  "phone is already taken": {
    field: "phone",
    message: "Bu telefon raqami boshqa xodimga biriktirilgan",
  },
  "telegramId is already taken": {
    field: "telegramId",
    message: "Bu Telegram ID boshqa xodimga biriktirilgan",
  },
};

/**
 * 400 validation messages start with the field name (class-validator). The form checks the
 * same rules first, so these only show if the two ever disagree.
 */
const invalidFieldMessages: Record<EmployeeField, string> = {
  fullName: "F.I.Sh. ni tekshiring",
  phone: "Telefon raqamini tekshiring",
  telegramId: "Telegram ID faqat raqamlardan iborat boʻladi",
  department: "Boʻlimni tekshiring",
  position: "Lavozimni tekshiring",
  hiredAt: "Sanani toʻgʻri kiriting",
  defaultSharePercent: "Foiz 0 dan 100 gacha, koʻpi bilan 2 xonali kasr boʻlishi kerak",
};

/**
 * Messages from the access rules and status checks (handoff §6), keyed by their exact
 * English text. A 403 with one of these is shown to the user as it is, translated.
 */
const actionMessages: Record<string, string> = {
  "You can't deactivate yourself": "Oʻzingizni bloklay olmaysiz.",
  "You can't archive yourself": "Oʻzingizni arxivlay olmaysiz.",
  "You can't delete yourself": "Oʻzingizni oʻchira olmaysiz.",
  "You can't change a user who has more access than you":
    "Sizdan koʻproq ruxsatga ega xodimni oʻzgartira olmaysiz.",
  "At least one active super admin must remain": "Kamida bitta faol super admin qolishi kerak.",
  "Restore the employee before editing": "Tahrirlash uchun avval xodimni arxivdan tiklang.",
  "Restore the employee first": "Avval xodimni arxivdan tiklang.",
  "Employee is already archived": "Xodim allaqachon arxivda.",
  "Employee is not archived": "Xodim arxivda emas.",
  "Only archived employees can be deleted permanently":
    "Faqat arxivdagi xodimni butunlay oʻchirish mumkin.",
  "Employee not found": "Xodim topilmadi. Ehtimol, u oʻchirilgan.",
  "You do not have permission to do this": "Bu amalni bajarishga ruxsatingiz yoʻq.",
  "You can't change your own access": "Oʻz rol va ruxsatlaringizni oʻzgartira olmaysiz.",
  "You can't grant permissions you don't have":
    "Faqat oʻzingizda bor ruxsatlarni berish yoki olib qoʻyish mumkin.",
  "Only a super admin can give or remove the super admin role":
    "Super admin rolini faqat super admin bera yoki olib qoʻya oladi.",
  "Use your profile to change your own login":
    "Oʻz loginingizni “Mening hisobim” sahifasida oʻzgartirasiz.",
  "You can't remove your own login": "Oʻz loginingizni olib tashlay olmaysiz.",
  "Employee has no web login": "Xodimda saytga kirish logini yoʻq.",
  "The last super admin with a login can't lose it":
    "Loginli yagona super admindan loginni olib boʻlmaydi.",
};

/** Messages that name an item: "Unknown role: 7", "Unknown permission: orders.read". */
const unknownItemMessages: [prefix: string, message: string][] = [
  ["Unknown role:", "Tanlangan rollardan biri oʻchirilgan. Sahifani yangilang."],
  ["Unknown permission:", "Tanlangan ruxsatlardan biri endi mavjud emas. Sahifani yangilang."],
];

/** Errors from the status, archive and delete actions. */
export function getEmployeeActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  const known = actionMessages[error.message];
  if (known) return known;
  const unknownItem = unknownItemMessages.find(([prefix]) => error.message.startsWith(prefix));
  if (unknownItem) return unknownItem[1];
  if (error.status === 403) return "Bu amalni bajarishga ruxsatingiz yoʻq.";
  if (error.status === 404) return actionMessages["Employee not found"];
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return SERVER_ERROR;
}

/** Errors from POST /users and PATCH /users/:id. */
export function getEmployeeFormError(error: unknown): EmployeeFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };

  const conflict = conflicts[error.message];
  if (conflict) return conflict;
  const known = actionMessages[error.message];
  if (known) return { message: known };

  if (error.status === 400) {
    for (const message of error.messages) {
      const field = (Object.keys(invalidFieldMessages) as EmployeeField[]).find((name) =>
        message.startsWith(`${name} `),
      );
      if (field) return { field, message: invalidFieldMessages[field] };
    }
    return { message: "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring." };
  }
  if (error.status === 403) return { message: "Bu amalni bajarishga ruxsatingiz yoʻq." };
  if (error.status === 429) return { message: TOO_MANY_REQUESTS };
  return { message: SERVER_ERROR };
}

/** A translated error from PUT /users/:id/credentials, on its field when it names one. */
export type LoginFormError = {
  field?: Exclude<keyof LoginFormValues, "confirmPassword">;
  message: string;
};

/** Errors from setting an employee's web login. */
export function getLoginFormError(error: unknown): LoginFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };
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
  return { message: getEmployeeActionError(error) };
}
