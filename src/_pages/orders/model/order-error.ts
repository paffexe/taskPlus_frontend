import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT as NETWORK_ERROR,
  SERVER_ERROR_TEXT as SERVER_ERROR,
  TOO_MANY_REQUESTS_TEXT as TOO_MANY_REQUESTS,
} from "@/shared/api";

const MANAGER_CANT =
  "Bu xodim menejer boʻla olmaydi: u ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.";

/** Exact English messages (handoff §10) → Uzbek. */
const messages: Record<string, string> = {
  "Project not found": "Loyiha topilmadi yoki oʻchirilgan. Boshqasini tanlang.",
  "Restore the client first": "Mijoz arxivda: avval mijozni arxivdan tiklang.",
  "Restore the project first": "Loyiha arxivda: avval loyihani arxivdan tiklang.",
  "projectId must be a project of the same client":
    "Buyurtmani faqat shu mijozning boshqa loyihasiga oʻtkazish mumkin.",
  "serviceId must be an active service": "Bu xizmat arxivda yoki oʻchirilgan. Boshqasini tanlang.",
  "soldById must be an active employee": "Sotgan xodim ishdan ketgan yoki arxivda. Boshqasini tanlang.",
  "userId must be an active employee":
    "Jamoaga qoʻshilgan xodimlardan biri ishdan ketgan yoki arxivda.",
  "managerId is required: the project has no active manager":
    "Loyihaning faol menejeri yoʻq: masʼul menejerni tanlang.",
  "managerId must be an active manager or head": MANAGER_CANT,
  "toManagerId must be an active manager or head":
    "Yangi menejer ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.",
  "fromManagerId and toManagerId must differ": "Buyurtmalar allaqachon shu menejerda.",
  "agreedAmount and currency must be sent together": "Summa va valyutani birga kiriting.",
  "currency cannot change: the order has payments":
    "Buyurtmada toʻlov bor: valyutani oʻzgartirib boʻlmaydi, faqat summani.",
  "currency cannot change: the order has planned payments":
    "Buyurtmaning toʻlov jadvali bor: valyutani oʻzgartirib boʻlmaydi, faqat summani.",
  "Order cannot move to this status":
    "Buyurtmani bu holatga oʻtkazib boʻlmaydi. Sahifani yangilab, qayta urinib koʻring.",
  "date is only used for Delivered and Accepted":
    "Sana faqat “Topshirildi” va “Qabul qilindi” uchun kiritiladi.",
  "reason is required to move an order back": "Oldingi holatga qaytarish sababini yozing.",
  "Order is closed": "Buyurtma yopilgan: uni oʻzgartirib boʻlmaydi.",
  "Reopen the order first": "Buyurtma bekor qilingan: oʻzgartirish uchun avval qayta oching.",
  "Restore the order first": "Avval buyurtmani arxivdan tiklang.",
  "Order is already archived": "Buyurtma allaqachon arxivda.",
  "Order is not archived": "Buyurtma arxivda emas.",
  "Only archived orders can be deleted permanently":
    "Faqat arxivdagi buyurtmani butunlay oʻchirish mumkin.",
  "Order is still used by other records":
    "Buyurtmaga toʻlov, toʻlov jadvali, topshirish yoki oʻzgartirish soʻrovi bogʻlangan: uni faqat arxivda saqlash mumkin.",
  "partIds must be active parts": "Tanlangan qismlardan biri arxivda. Sahifani yangilang.",
  "You do not have permission to do this": FORBIDDEN_TEXT,
  "Order not found": "Buyurtma topilmadi. Ehtimol, u oʻchirilgan.",
  "Part not found": "Qism topilmadi. Ehtimol, u oʻchirilgan.",
};

/** The dates an order records, as the backend names them in its messages. */
export const ORDER_DATE_FIELDS = [
  "agreedAt",
  "startedAt",
  "deadline",
  "deliveredAt",
  "acceptedAt",
] as const;
export type OrderDateField = (typeof ORDER_DATE_FIELDS)[number];

export const orderDateLabels: Record<OrderDateField, string> = {
  agreedAt: "Kelishilgan sana",
  startedAt: "Boshlangan sana",
  deadline: "Muddat",
  deliveredAt: "Topshirilgan sana",
  acceptedAt: "Qabul qilingan sana",
};

const isDateField = (value: string): value is OrderDateField =>
  (ORDER_DATE_FIELDS as readonly string[]).includes(value);

/**
 * `<field> must not be in the future`, `<field> must not be before <other>`,
 * `<field> is set by the status` → the field and its Uzbek text.
 */
export function dateRuleError(text: string): { field: OrderDateField; message: string } | null {
  const future = /^(\w+) must not be in the future$/.exec(text);
  if (future && isDateField(future[1])) {
    return { field: future[1], message: "Kelajakdagi sana boʻlmaydi" };
  }
  const before = /^(\w+) must not be before (\w+)$/.exec(text);
  if (before && isDateField(before[1]) && isDateField(before[2])) {
    return {
      field: before[1],
      message: `${orderDateLabels[before[2]]}dan oldin boʻlmaydi`,
    };
  }
  const byStatus = /^(\w+) is set by the status$/.exec(text);
  if (byStatus && isDateField(byStatus[1])) {
    return { field: byStatus[1], message: "Bu sana holat oʻzgarganda qoʻyiladi" };
  }
  return null;
}

function commonError(error: ApiError): string {
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return SERVER_ERROR;
}

/** Status moves, team, manager, archive, restore and delete errors. */
export function getOrderActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  const known = messages[error.message];
  if (known) return known;
  for (const text of error.messages) {
    const date = dateRuleError(text);
    if (date) return `${orderDateLabels[date.field]}: ${date.message.toLowerCase()}.`;
    const plain = messages[text];
    if (plain) return plain;
  }
  if (error.status === 404) return messages["Order not found"];
  if (error.status === 400) {
    if (error.messages.some((text) => text.startsWith("reason"))) {
      return "Sabab 500 belgidan oshmasin.";
    }
    if (error.messages.some((text) => /partIds/.test(text))) {
      return "Har bir odamga 1 tadan 10 tagacha qism belgilang.";
    }
    return "Maʼlumotlar notoʻgʻri. Qayta urinib koʻring.";
  }
  return commonError(error);
}

/** Order form fields a server message can point at. */
export type OrderFormField =
  | "project"
  | "service"
  | "moduleName"
  | "soldBy"
  | "manager"
  | "agreedAmount"
  | "note"
  | OrderDateField;

const messageFields: Record<string, OrderFormField> = {
  "Project not found": "project",
  "Restore the client first": "project",
  "Restore the project first": "project",
  "projectId must be a project of the same client": "project",
  "serviceId must be an active service": "service",
  "soldById must be an active employee": "soldBy",
  "managerId is required: the project has no active manager": "manager",
  "managerId must be an active manager or head": "manager",
  "agreedAmount and currency must be sent together": "agreedAmount",
  "currency cannot change: the order has payments": "agreedAmount",
  "currency cannot change: the order has planned payments": "agreedAmount",
};

export type OrderFormError = { field?: OrderFormField; message: string };

/** Errors from POST /orders and PATCH /orders/:id. */
export function getOrderFormError(error: unknown): OrderFormError {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR };
  const known = messages[error.message];
  if (known) return { field: messageFields[error.message], message: known };
  if (error.status === 400) {
    for (const text of error.messages) {
      const date = dateRuleError(text);
      if (date) return date;
      if (text.startsWith("moduleName")) {
        return { field: "moduleName", message: "Nomini tekshiring (1–200 belgi)" };
      }
      if (text.startsWith("agreedAmount")) {
        return { field: "agreedAmount", message: "Summani tekshiring: butun son, 15 raqamgacha" };
      }
      if (text.startsWith("note")) {
        return { field: "note", message: "Izoh 2000 belgidan oshmasin" };
      }
      for (const field of ORDER_DATE_FIELDS) {
        if (text.startsWith(`${field} must be a date`)) {
          return { field, message: "Sanani tekshiring" };
        }
      }
    }
    return { message: "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring." };
  }
  if (error.status === 404) return { message: messages["Order not found"] };
  return { message: commonError(error) };
}
