import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

const MANAGER_CANT =
  (t: Translator) => t("orders.orderError.buXodimMenejerBola");

/** Exact English messages (handoff §10) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Project not found": t("orders.orderError.loyihaTopilmadiYokiOchirilgan"),
  "Restore the client first": t("orders.orderError.mijozArxivdaAvvalMijozni"),
  "Restore the project first": t("orders.orderError.loyihaArxivdaAvvalLoyihani"),
  "projectId must be a project of the same client":
    t("orders.orderError.buyurtmaniFaqatShuMijozning"),
  "serviceId must be an active service": t("orders.orderError.buXizmatArxivdaYoki"),
  "soldById must be an active employee": t("orders.orderError.sotganXodimIshdanKetgan"),
  "userId must be an active employee":
    t("orders.orderError.jamoagaQoshilganXodimlardanBiri"),
  "managerId is required: the project has no active manager":
    t("orders.orderError.loyihaningFaolMenejeriYoq"),
  "managerId must be an active manager or head": MANAGER_CANT(t),
  "toManagerId must be an active manager or head":
    t("orders.orderError.yangiMenejerIshdanKetgan"),
  "fromManagerId and toManagerId must differ": t("orders.orderError.buyurtmalarAllaqachonShuMenejerda"),
  "agreedAmount and currency must be sent together": t("orders.orderError.summaVaValyutaniBirga"),
  "currency cannot change: the order has payments":
    t("orders.orderError.buyurtmadaTolovBorValyutani"),
  "currency cannot change: the order has planned payments":
    t("orders.orderError.buyurtmaningTolovJadvaliBor"),
  "Order cannot move to this status":
    t("orders.orderError.buyurtmaniBuHolatgaOtkazib"),
  "date is only used for Delivered and Accepted":
    t("orders.orderError.sanaFaqatTopshirildiVa"),
  "reason is required to move an order back": t("orders.orderError.oldingiHolatgaQaytarishSababini"),
  "Order is closed": t("orders.orderError.buyurtmaYopilganUniOzgartirib"),
  "Reopen the order first": t("orders.orderError.buyurtmaBekorQilinganOzgartirish"),
  "Restore the order first": t("orders.orderError.avvalBuyurtmaniArxivdanTiklang"),
  "Order is already archived": t("orders.orderError.buyurtmaAllaqachonArxivda"),
  "Order is not archived": t("orders.orderError.buyurtmaArxivdaEmas"),
  "Only archived orders can be deleted permanently":
    t("orders.orderError.faqatArxivdagiBuyurtmaniButunlay"),
  "Order is still used by other records":
    t("orders.orderError.buyurtmagaTolovTolovJadvali"),
  "partIds must be active parts": t("orders.orderError.tanlanganQismlardanBiriArxivda"),
  "You do not have permission to do this": t(ERROR_KEYS.forbidden),
  "Order not found": t("orders.orderError.buyurtmaTopilmadiEhtimolU"),
  "Part not found": t("orders.orderError.qismTopilmadiEhtimolU"),
});

/** The dates an order records, as the backend names them in its messages. */
export const ORDER_DATE_FIELDS = [
  "agreedAt",
  "startedAt",
  "deadline",
  "deliveredAt",
  "acceptedAt",
] as const;
export type OrderDateField = (typeof ORDER_DATE_FIELDS)[number];

export const orderDateLabels = (t: Translator): Record<OrderDateField, string> => ({
  agreedAt: t("orders.orderError.agreedAt"),
  startedAt: t("orders.orderError.startedAt"),
  deadline: t("orders.orderError.deadline"),
  deliveredAt: t("orders.orderError.deliveredAt"),
  acceptedAt: t("orders.orderError.acceptedAt"),
});

const isDateField = (value: string): value is OrderDateField =>
  (ORDER_DATE_FIELDS as readonly string[]).includes(value);

/**
 * `<field> must not be in the future`, `<field> must not be before <other>`,
 * `<field> is set by the status` → the field and its Uzbek text.
 */
export function dateRuleError(t: Translator, text: string): { field: OrderDateField; message: string } | null {
  const future = /^(\w+) must not be in the future$/.exec(text);
  if (future && isDateField(future[1])) {
    return { field: future[1], message: t("orders.orderError.kelajakdagiSanaBolmaydi") };
  }
  const before = /^(\w+) must not be before (\w+)$/.exec(text);
  if (before && isDateField(before[1]) && isDateField(before[2])) {
    return {
      field: before[1],
      message: t("orders.orderError.danOldinBolmaydi", { value: orderDateLabels(t)[before[2]] }),
    };
  }
  const byStatus = /^(\w+) is set by the status$/.exec(text);
  if (byStatus && isDateField(byStatus[1])) {
    return { field: byStatus[1], message: t("orders.orderError.buSanaHolatOzgarganda") };
  }
  return null;
}

function commonError(t: Translator, error: ApiError): string {
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Status moves, team, manager, archive, restore and delete errors. */
export function getOrderActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  for (const text of error.messages) {
    const date = dateRuleError(t, text);
    if (date) return `${orderDateLabels(t)[date.field]}: ${date.message.toLowerCase()}.`;
    const plain = messages(t)[text];
    if (plain) return plain;
  }
  // i18n-ignore
  if (error.status === 404) return messages(t)["Order not found"];
  if (error.status === 400) {
    if (error.messages.some((text) => text.startsWith("reason"))) {
      return t("common.reasonMax");
    }
    if (error.messages.some((text) => /partIds/.test(text))) {
      return t("orders.orderError.partsPerPerson");
    }
    return t("orders.orderError.malumotlarNotogriQaytaUrinib");
  }
  return commonError(t, error);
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
export function getOrderFormError(t: Translator, error: unknown): OrderFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };
  const known = messages(t)[error.message];
  if (known) return { field: messageFields[error.message], message: known };
  if (error.status === 400) {
    for (const text of error.messages) {
      const date = dateRuleError(t, text);
      if (date) return date;
      if (text.startsWith("moduleName")) {
        return { field: "moduleName", message: t("orders.orderError.nameLength") };
      }
      if (text.startsWith("agreedAmount")) {
        return { field: "agreedAmount", message: t("orders.orderError.summaniTekshiringButunSon") };
      }
      if (text.startsWith("note")) {
        return { field: "note", message: t("orders.orderError.izoh2000BelgidanOshmasin") };
      }
      for (const field of ORDER_DATE_FIELDS) {
        if (text.startsWith(`${field} must be a date`)) {
          return { field, message: t("orders.orderError.sananiTekshiring") };
        }
      }
    }
    return { message: t("orders.orderError.malumotlarNotogriMaydonlarniTekshiring") };
  }
  // i18n-ignore
  if (error.status === 404) return { message: messages(t)["Order not found"] };
  return { message: commonError(t, error) };
}
