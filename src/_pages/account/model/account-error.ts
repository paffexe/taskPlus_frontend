import { ApiError } from "@/shared/api";

const NETWORK_ERROR = "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring.";
const SERVER_ERROR = "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring.";

export function getProfileErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  if (error.status === 409) return "Bu telefon raqami boshqa xodimga biriktirilgan.";
  if (error.status === 400) return "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring.";
  return SERVER_ERROR;
}

export function getPasswordErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  if (error.status === 400 || error.status === 401 || error.status === 403) {
    return "Joriy parol notoʻgʻri.";
  }
  if (error.status === 429) {
    return "Urinishlar soni juda koʻp. Birozdan soʻng qayta urinib koʻring.";
  }
  return SERVER_ERROR;
}

export function getLoadErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Sessiya tugagan. Qaytadan tizimga kiring.";
  }
  return error instanceof ApiError ? SERVER_ERROR : NETWORK_ERROR;
}
