import { ApiError } from "@/shared/api";

/** Turns a failed login request into a message for the user, in Uzbek. */
export function getLoginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
      case 401:
        return "Login yoki parol notoʻgʻri.";
      case 403:
        return "Hisobingiz faol emas. Administratorga murojaat qiling.";
      case 429:
        return "Urinishlar soni juda koʻp. Birozdan soʻng qayta urinib koʻring.";
      default:
        return "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring.";
    }
  }
  return "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring.";
}
