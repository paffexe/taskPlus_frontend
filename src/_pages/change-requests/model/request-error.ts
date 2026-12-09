import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";

const NOT_FOUND = "Soʻrov topilmadi. Ehtimol, u oʻchirilgan yoki endi sizga biriktirilmagan.";

/** Exact English messages (handoff §13, and §10 for the order it turns into) → Uzbek. */
const messages: Record<string, string> = {
  "Change request not found": NOT_FOUND,
  "Project not found": "Loyiha topilmadi yoki oʻchirilgan. Boshqasini tanlang.",
  "Restore the client first": "Mijoz arxivda: avval mijozni arxivdan tiklang.",
  "Restore the project first": "Loyiha arxivda: avval loyihani arxivdan tiklang.",
  "Restore the request first": "Avval soʻrovni arxivdan tiklang.",
  "projectId must be a project of the same client":
    "Soʻrovni faqat shu mijozning boshqa loyihasiga oʻtkazish mumkin.",
  "managerId is required: the project has no active manager":
    "Loyihaning faol menejeri yoʻq: masʼul menejerni tanlang.",
  "managerId must be an active manager or head":
    "Bu xodim menejer boʻla olmaydi: u ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.",
  "toManagerId must be an active manager or head":
    "Yangi menejer ishdan ketgan yoki unda “Menejer” / “Rahbar” roli yoʻq.",
  "fromManagerId and toManagerId must differ": "Soʻrovlar allaqachon shu menejerda.",
  "assigneeId must be an active employee": "Bu xodim ishdan ketgan yoki arxivda. Boshqasini tanlang.",
  "Assign someone first": "Avval soʻrovni xodimga biriktiring.",
  "Request cannot move to this status":
    "Soʻrovni bu holatga oʻtkazib boʻlmaydi. Sahifani yangilab, qayta urinib koʻring.",
  "Reopen the request first": "Soʻrov yopilgan: oʻzgartirish uchun avval qayta oching.",
  "Request was turned into an order":
    "Soʻrov buyurtmaga aylantirilgan: endi uni oʻzgartirib boʻlmaydi.",
  "reason is required to reject a request": "Rad etish sababini yozing.",
  "reason is required to move a request back": "Sababini yozing.",
  "date is only used for Done": "Sana faqat “Bajarildi” uchun kiritiladi.",
  "Request is already archived": "Soʻrov allaqachon arxivda.",
  "Request is not archived": "Soʻrov arxivda emas.",
  "Only archived requests can be deleted permanently":
    "Faqat arxivdagi soʻrovni butunlay oʻchirish mumkin.",
  "serviceId must be an active service": "Bu xizmat arxivda yoki oʻchirilgan. Boshqasini tanlang.",
  "soldById must be an active employee": "Sotgan xodim ishdan ketgan yoki arxivda. Boshqasini tanlang.",
  "partIds is required: the request has an active assignee": "Kamida bitta qism tanlang",
  "partIds is only used when the request has an active assignee":
    "Ijrochi oʻzgargan. Sahifani yangilab, qayta urinib koʻring.",
  "partIds must be active parts": "Tanlangan qismlardan biri arxivda. Sahifani yangilang.",
  "userId must be an active employee":
    "Ijrochi ishdan ketgan yoki arxivda. Sahifani yangilab, qayta urinib koʻring.",
  "You do not have permission to do this": FORBIDDEN_TEXT,
};

/** Dates the backend names in its messages: the request's, and its order's. */
const dateLabels = {
  receivedOn: "Kelgan sana",
  deadline: "Muddat",
  doneOn: "Bajarilgan sana",
  agreedAt: "Kelishilgan sana",
  startedAt: "Boshlanish sanasi",
} as const;
export type RequestDateField = keyof typeof dateLabels;

const isDateField = (value: string): value is RequestDateField => value in dateLabels;

export const FUTURE_DATE_TEXT = "Kelajakdagi sana boʻlmaydi";

/** "Kelgan sana" → "Kelgan sanadan oldin boʻlmaydi". */
export function beforeDateText(field: RequestDateField): string {
  return `${dateLabels[field]}dan oldin boʻlmaydi`;
}

/** `<field> must not be in the future` and the like → the field and its Uzbek text. */
export function dateRuleError(text: string): { field: RequestDateField; message: string } | null {
  const future = /^(\w+) must not be in the future$/.exec(text);
  if (future && isDateField(future[1])) return { field: future[1], message: FUTURE_DATE_TEXT };
  const before = /^(\w+) must not be before (\w+)$/.exec(text);
  if (before && isDateField(before[1]) && isDateField(before[2])) {
    return { field: before[1], message: beforeDateText(before[2]) };
  }
  if (text === "doneOn is set by the status") {
    return { field: "doneOn", message: "Bu sana “Bajarildi” holatida qoʻyiladi" };
  }
  const malformed = /^(\w+) must be a date/.exec(text);
  if (malformed && isDateField(malformed[1])) {
    return { field: malformed[1], message: "Sanani tekshiring" };
  }
  return null;
}

function commonError(error: ApiError): string {
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 404) return NOT_FOUND;
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  if (error.status === 400) return "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring.";
  return SERVER_ERROR_TEXT;
}

/** Status moves, assignee, manager, archive, restore and delete errors. */
export function getRequestActionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  for (const text of error.messages) {
    if (messages[text]) return messages[text];
    const date = dateRuleError(text);
    if (date) return `${dateLabels[date.field]}: ${date.message.toLowerCase()}.`;
    if (text.startsWith("reason")) return `Sabab 500 belgidan oshmasin.`;
  }
  return commonError(error);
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
const fieldRules: [prefix: string, field: string, message: string][] = [
  ["title", "title", "Nomini tekshiring (1–200 belgi)"],
  ["moduleName", "moduleName", "Nomini tekshiring (200 belgigacha)"],
  ["requestedBy", "requestedBy", "200 belgidan oshmasin"],
  ["description", "description", "5000 belgidan oshmasin"],
  ["note", "note", "Izoh 2000 belgidan oshmasin"],
  ["agreedAmount", "agreedAmount", "Summani tekshiring: butun son, 15 raqamgacha"],
  ["currency", "agreedAmount", "Valyutani tekshiring"],
  ["partIds", "partIds", "1 tadan 10 tagacha qism tanlang"],
];

/**
 * Errors of the request form and of "turn into an order". `fields`: the form's own fields, so
 * a message about anything else is shown above the form.
 */
export function getRequestFormError<F extends string>(
  error: unknown,
  fields: readonly F[],
): { field?: F; message: string } {
  if (!(error instanceof ApiError)) return { message: NETWORK_ERROR_TEXT };
  const own = (field: string | undefined) => fields.find((name) => name === field);
  for (const text of error.messages) {
    if (messages[text]) return { field: own(messageFields[text]), message: messages[text] };
    const date = dateRuleError(text);
    if (date) return { field: own(date.field), message: date.message };
    const rule = fieldRules.find(([prefix]) => text.startsWith(prefix));
    if (rule) return { field: own(rule[1]), message: rule[2] };
  }
  return { message: commonError(error) };
}
