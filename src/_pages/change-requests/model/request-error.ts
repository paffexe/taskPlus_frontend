import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

const NOT_FOUND = (t: Translator) => t("changeRequests.requestError.sorovTopilmadiEhtimolU");

/** Exact English messages (handoff §13, and §10 for the order it turns into) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Change request not found": NOT_FOUND(t),
  "Project not found": t("changeRequests.requestError.loyihaTopilmadiYokiOchirilgan"),
  "Restore the client first": t("changeRequests.requestError.mijozArxivdaAvvalMijozni"),
  "Restore the project first": t("changeRequests.requestError.loyihaArxivdaAvvalLoyihani"),
  "Restore the request first": t("changeRequests.requestError.avvalSorovniArxivdanTiklang"),
  "projectId must be a project of the same client":
    t("changeRequests.requestError.sorovniFaqatShuMijozning"),
  "managerId is required: the project has no active manager":
    t("changeRequests.requestError.loyihaningFaolMenejeriYoq"),
  "managerId must be an active manager or head":
    t("changeRequests.requestError.buXodimMenejerBola"),
  "toManagerId must be an active manager or head":
    t("changeRequests.requestError.yangiMenejerIshdanKetgan"),
  "fromManagerId and toManagerId must differ": t("changeRequests.requestError.sorovlarAllaqachonShuMenejerda"),
  "assigneeId must be an active employee": t("changeRequests.requestError.buXodimIshdanKetgan"),
  "Assign someone first": t("changeRequests.requestError.avvalSorovniXodimgaBiriktiring"),
  "Request cannot move to this status":
    t("changeRequests.requestError.sorovniBuHolatgaOtkazib"),
  "Reopen the request first": t("changeRequests.requestError.sorovYopilganOzgartirishUchun"),
  "Request was turned into an order":
    t("changeRequests.requestError.sorovBuyurtmagaAylantirilganEndi"),
  "reason is required to reject a request": t("changeRequests.requestError.radEtishSababiniYozing"),
  "reason is required to move a request back": t("changeRequests.requestError.sababiniYozing"),
  "date is only used for Done": t("changeRequests.requestError.sanaFaqatBajarildiUchun"),
  "Request is already archived": t("changeRequests.requestError.sorovAllaqachonArxivda"),
  "Request is not archived": t("changeRequests.requestError.sorovArxivdaEmas"),
  "Only archived requests can be deleted permanently":
    t("changeRequests.requestError.faqatArxivdagiSorovniButunlay"),
  "serviceId must be an active service": t("changeRequests.requestError.buXizmatArxivdaYoki"),
  "soldById must be an active employee": t("changeRequests.requestError.sotganXodimIshdanKetgan"),
  "partIds is required: the request has an active assignee": t("changeRequests.requestError.kamidaBittaQismTanlang"),
  "partIds is only used when the request has an active assignee":
    t("changeRequests.requestError.ijrochiOzgarganSahifaniYangilab"),
  "partIds must be active parts": t("changeRequests.requestError.tanlanganQismlardanBiriArxivda"),
  "userId must be an active employee":
    t("changeRequests.requestError.ijrochiIshdanKetganYoki"),
  "You do not have permission to do this": t(ERROR_KEYS.forbidden),
});

/** Dates the backend names in its messages: the request's, and its order's. */
const dateLabels = (t: Translator) => ({
  receivedOn: t("changeRequests.requestError.receivedOn"),
  deadline: t("changeRequests.requestError.deadline"),
  doneOn: t("changeRequests.requestError.doneOn"),
  agreedAt: t("changeRequests.requestError.agreedAt"),
  startedAt: t("changeRequests.requestError.startedAt"),
} as const);
export type RequestDateField = keyof ReturnType<typeof dateLabels>;

const isDateField = (t: Translator, value: string): value is RequestDateField => value in dateLabels(t);

export const FUTURE_DATE_TEXT = (t: Translator) => t("changeRequests.requestError.kelajakdagiSanaBolmaydi");

/** "Kelgan sana" → "Kelgan sanadan oldin boʻlmaydi". */
export function beforeDateText(t: Translator, field: RequestDateField): string {
  return t("changeRequests.requestError.danOldinBolmaydi", { value: dateLabels(t)[field] });
}

/** `<field> must not be in the future` and the like → the field and its Uzbek text. */
export function dateRuleError(t: Translator, text: string): { field: RequestDateField; message: string } | null {
  const future = /^(\w+) must not be in the future$/.exec(text);
  if (future && isDateField(t, future[1])) return { field: future[1], message: FUTURE_DATE_TEXT(t) };
  const before = /^(\w+) must not be before (\w+)$/.exec(text);
  if (before && isDateField(t, before[1]) && isDateField(t, before[2])) {
    return { field: before[1], message: beforeDateText(t, before[2]) };
  }
  if (text === "doneOn is set by the status") {
    return { field: "doneOn", message: t("changeRequests.requestError.buSanaBajarildiHolatida") };
  }
  const malformed = /^(\w+) must be a date/.exec(text);
  if (malformed && isDateField(t, malformed[1])) {
    return { field: malformed[1], message: t("changeRequests.requestError.sananiTekshiring") };
  }
  return null;
}

function commonError(t: Translator, error: ApiError): string {
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 404) return NOT_FOUND(t);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  if (error.status === 400) return t("changeRequests.requestError.malumotlarNotogriMaydonlarniTekshiring");
  return t(ERROR_KEYS.server);
}

/** Status moves, assignee, manager, archive, restore and delete errors. */
export function getRequestActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  for (const text of error.messages) {
    if (messages(t)[text]) return messages(t)[text];
    const date = dateRuleError(t, text);
    if (date) return `${dateLabels(t)[date.field]}: ${date.message.toLowerCase()}.`;
    if (text.startsWith("reason")) return t("changeRequests.requestError.sabab500BelgidanOshmasin");
  }
  return commonError(t, error);
}

/** Which form field each message is about. */
const messageFields: Record<string, string> = {
  "Project not found": "project",
  "Restore the client first": "project",
  "Restore the project first": "project",
  "projectId must be a project of the same client": "project",
  "managerId is required: the project has no active manager": "manager",
  "managerId must be an active manager or head": "manager",
  "assigneeId must be an active employee": "assignee",
  "serviceId must be an active service": "service",
  "soldById must be an active employee": "soldBy",
  "partIds is required: the request has an active assignee": "partIds",
  "partIds must be active parts": "partIds",
};

/** The start of a validation message → the form field and its text. */
const fieldRules = (t: Translator): [prefix: string, field: string, message: string][] => [
  ["title", "title", t("changeRequests.requestError.nameLength")],
  ["moduleName", "moduleName", t("changeRequests.requestError.nominiTekshiring200Belgigacha")],
  ["requestedBy", "requestedBy", t("changeRequests.requestForm.maxLength", { max: 200 })],
  ["description", "description", t("changeRequests.requestForm.maxLength", { max: 5000 })],
  ["note", "note", t("changeRequests.requestError.izoh2000BelgidanOshmasin")],
  ["agreedAmount", "agreedAmount", t("changeRequests.requestError.summaniTekshiringButunSon")],
  ["currency", "agreedAmount", t("changeRequests.requestError.valyutaniTekshiring")],
  ["partIds", "partIds", t("changeRequests.requestError.n1Tadan10Tagacha")],
];

/**
 * Errors of the request form and of "turn into an order". `fields`: the form's own fields, so
 * a message about anything else is shown above the form.
 */
export function getRequestFormError<F extends string>(t: Translator, 
  error: unknown,
  fields: readonly F[],
): { field?: F; message: string } {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };
  const own = (field: string | undefined) => fields.find((name) => name === field);
  for (const text of error.messages) {
    if (messages(t)[text]) return { field: own(messageFields[text]), message: messages(t)[text] };
    const date = dateRuleError(t, text);
    if (date) return { field: own(date.field), message: date.message };
    const rule = fieldRules(t).find(([prefix]) => text.startsWith(prefix));
    if (rule) return { field: own(rule[1]), message: rule[2] };
  }
  return { message: commonError(t, error) };
}
