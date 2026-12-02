import { ApiError } from "@/shared/api";

/** Turns a failed login request into a message for the user, in Uzbek (handoff §4). */
export function getLoginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      // The backend answers 401 for every failure (unknown user, wrong password, inactive).
      case 401:
        return "Login yoki parol notoʻgʻri.";
      case 400:
        return "Maʼlumotlar notoʻgʻri. Login va parolni tekshiring.";
      case 403:
        return "Server bu manzildan kelgan soʻrovlarni qabul qilmayapti. Administratorga murojaat qiling.";
      case 429:
        return "Urinishlar soni juda koʻp. Bir daqiqadan soʻng qayta urinib koʻring.";
      default:
        return "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring.";
    }
  }
  return "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring.";
}
