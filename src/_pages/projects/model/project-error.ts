import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { ProjectFormValues } from "./project-form";
import type { Translator } from "@/shared/i18n";

const MANAGER_CANT =
  (t: Translator) => t("projects.projectError.buXodimMenejerBola");

/** Exact English messages (handoff §8) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Client not found": t("projects.projectError.mijozTopilmadiYokiOchirilgan"),
  "Restore the client first": t("projects.projectError.mijozArxivdaAvvalMijozni"),
  "managerId is required: the client has no active manager":
    t("projects.projectError.mijozningFaolMenejeriYoq"),
  "managerId must be an active manager or head": MANAGER_CANT(t),
  "toManagerId must be an active manager or head":
    t("projects.projectError.yangiMenejerIshdanKetgan"),
  "fromManagerId and toManagerId must differ": t("projects.projectError.loyihalarAllaqachonShuMenejerda"),
  "statusId must be an active status": t("projects.projectError.buStatusArxivdaYoki"),
  "Restore the project first": t("projects.projectError.avvalLoyihaniArxivdanTiklang"),
  "Project is already archived": t("projects.projectError.loyihaAllaqachonArxivda"),
  "Project is not archived": t("projects.projectError.loyihaArxivdaEmas"),
  "Only archived projects can be deleted permanently":
    t("projects.projectError.faqatArxivdagiLoyihaniButunlay"),
  "Project not found": t("projects.projectError.loyihaTopilmadiEhtimolU"),
  "Project is still used by other records":
    t("projects.projectError.loyihaningBuyurtmalariYokiOzgartirish"),
  "Status not found": t("projects.projectError.statusTopilmadiEhtimolU"),
});

/** Which form field a message is about. */
const messageFields: Record<string, keyof ProjectFormValues> = {
  "Client not found": "client",
  "Restore the client first": "client",
  "managerId is required: the client has no active manager": "manager",
  "managerId must be an active manager or head": "manager",
  "statusId must be an active status": "statusId",
};

function commonError(t: Translator, error: ApiError): string {
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Archive, restore, delete, manager change and reassign errors. */
export function getProjectActionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  if (error.status === 409) return t("projects.projectError.tiklabBolmadiShuMijozda");
  // i18n-ignore
  if (error.status === 404) return messages(t)["Project not found"];
  if (error.status === 400) {
    if (error.messages.some((text) => text.startsWith("reason"))) {
      return t("common.reasonMax");
    }
    return t("projects.projectError.malumotlarNotogriQaytaUrinib");
  }
  return commonError(t, error);
}

export type ProjectFormError = { field?: keyof ProjectFormValues; message: string };

/** Errors from POST /projects and PATCH /projects/:id. */
export function getProjectFormError(t: Translator, error: unknown): ProjectFormError {
  if (!(error instanceof ApiError)) return { message: t(ERROR_KEYS.network) };
  const known = messages(t)[error.message];
  if (known) return { field: messageFields[error.message], message: known };
  if (error.status === 409) {
    return { field: "name", message: t("projects.projectError.buMijozdaShuNomli") };
  }
  if (error.status === 400) {
    for (const text of error.messages) {
      if (text.startsWith("name")) return { field: "name", message: t("common.checkName") };
      if (text.startsWith("description")) {
        return { field: "description", message: t("common.checkDescription") };
      }
    }
    return { message: t("projects.projectError.malumotlarNotogriMaydonlarniTekshiring") };
  }
  // i18n-ignore
  if (error.status === 404) return { message: messages(t)["Project not found"] };
  return { message: commonError(t, error) };
}
