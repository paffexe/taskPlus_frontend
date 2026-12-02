import { ApiError } from "@/shared/api";
import type { EmployeeFormValues } from "./employee-form";

const NETWORK_ERROR = "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring.";
const SERVER_ERROR = "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring.";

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

/** Errors from POST /users. */
export function getEmployeeFormError(error: unknown): EmployeeFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };

  const conflict = conflicts[error.message];
  if (conflict) return conflict;

  if (error.status === 400) {
    for (const message of error.messages) {
      const field = (Object.keys(invalidFieldMessages) as EmployeeField[]).find((name) =>
        message.startsWith(`${name} `),
      );
      if (field) return { field, message: invalidFieldMessages[field] };
    }
    return { message: "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring." };
  }
  if (error.status === 403) return { message: "Xodim qoʻshishga ruxsatingiz yoʻq." };
  if (error.status === 429) {
    return { message: "Urinishlar soni juda koʻp. Bir daqiqadan soʻng qayta urinib koʻring." };
  }
  return { message: SERVER_ERROR };
}
