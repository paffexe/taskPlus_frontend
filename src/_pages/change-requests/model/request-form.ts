import Joi from "joi";
import type { RequestCard } from "@/entities/change-request";
import type { PickedEmployee } from "@/entities/employee";
import type { PickedManager } from "@/entities/manager";
import type { PickedProject } from "@/entities/project";
import type { CreateRequestDto, UpdateRequestDto } from "../api/request-mutations";
import { DESCRIPTION_MAX_LENGTH, SHORT_TEXT_MAX_LENGTH, TITLE_MAX_LENGTH } from "../config/limits";
import { FUTURE_DATE_TEXT, beforeDateText } from "./request-error";
import type { Translator } from "@/shared/i18n";

export type RequestFormValues = {
  project: PickedProject | null;
  title: string;
  description: string;
  moduleName: string;
  requestedBy: string;
  /** Dates are "YYYY-MM-DD", "" for none. */
  receivedOn: string;
  deadline: string;
  /** Only while the request is done. */
  doneOn: string;
  /** Only when creating; `null` = the project's manager. */
  manager: PickedManager | null;
  /** Only when creating; `null` = nobody yet. */
  assignee: PickedEmployee | null;
};

/** Fields a server message can point at. */
export const REQUEST_FORM_FIELDS = [
  "project",
  "title",
  "description",
  "moduleName",
  "requestedBy",
  "receivedOn",
  "deadline",
  "doneOn",
  "manager",
  "assignee",
] as const satisfies readonly (keyof RequestFormValues)[];

const tidy = (t: Translator, max: number) =>
  Joi.string()
    .allow("")
    .trim()
    .replace(/\s+/g, " ")
    .max(max)
    .messages({ "string.max": t("changeRequests.requestForm.maxLength", { max }) });

export function createRequestFormSchema(t: Translator) {
  return Joi.object<RequestFormValues>({
    project: Joi.object().unknown(true).required().messages({
      "any.required": t("common.chooseProject"),
      "object.base": t("common.chooseProject"),
    }),
    title: tidy(t, TITLE_MAX_LENGTH)
      .disallow("")
      .required()
      .messages({ "string.empty": t("changeRequests.requestForm.mijozNimaSoraganiniYozing"), "any.invalid": t("changeRequests.requestForm.mijozNimaSoraganiniYozing") }),
    description: Joi.string()
      .allow("")
      .trim()
      .max(DESCRIPTION_MAX_LENGTH)
      .messages({ "string.max": t("changeRequests.requestForm.maxLength", { max: DESCRIPTION_MAX_LENGTH }) }),
    moduleName: tidy(t, SHORT_TEXT_MAX_LENGTH),
    requestedBy: tidy(t, SHORT_TEXT_MAX_LENGTH),
    receivedOn: Joi.string().required().messages({ "string.empty": t("changeRequests.requestForm.kelganSananiTanlang") }),
    deadline: Joi.string().allow(""),
    doneOn: Joi.string().allow(""),
    manager: Joi.any(),
    assignee: Joi.any(),
  });
}

/** The date rules the backend checks (handoff §13), checked before sending. */
export function checkRequestDates(t: Translator, 
  values: RequestFormValues,
  today: string,
): { field: "receivedOn" | "deadline" | "doneOn"; message: string } | null {
  for (const field of ["receivedOn", "doneOn"] as const) {
    if (values[field] > today) return { field, message: FUTURE_DATE_TEXT(t) };
  }
  for (const field of ["deadline", "doneOn"] as const) {
    if (values[field] && values[field] < values.receivedOn) {
      return { field, message: beforeDateText(t, "receivedOn") };
    }
  }
  return null;
}

/** Defaults for a new request; `project`: picked beforehand (a project's "Yangi soʻrov"). */
export function newRequestFormValues(
  today: string,
  project: PickedProject | null,
): RequestFormValues {
  return {
    project,
    title: "",
    description: "",
    moduleName: "",
    requestedBy: "",
    receivedOn: today,
    deadline: "",
    doneOn: "",
    manager: null,
    assignee: null,
  };
}

export function toRequestFormValues(request: RequestCard): RequestFormValues {
  return {
    project: { id: request.project.id, name: request.project.name, client: request.client },
    title: request.title,
    description: request.description ?? "",
    moduleName: request.moduleName ?? "",
    requestedBy: request.requestedBy ?? "",
    receivedOn: request.receivedOn,
    deadline: request.deadline ?? "",
    doneOn: request.doneOn ?? "",
    manager: request.manager,
    assignee: request.assignee,
  };
}

export function toCreateRequestDto(values: RequestFormValues, today: string): CreateRequestDto {
  const dto: CreateRequestDto = { projectId: values.project!.id, title: values.title };
  if (values.description) dto.description = values.description;
  if (values.moduleName) dto.moduleName = values.moduleName;
  if (values.requestedBy) dto.requestedBy = values.requestedBy;
  // Not sent = today on the server.
  if (values.receivedOn !== today) dto.receivedOn = values.receivedOn;
  if (values.deadline) dto.deadline = values.deadline;
  if (values.manager) dto.managerId = values.manager.id;
  if (values.assignee) dto.assigneeId = values.assignee.id;
  return dto;
}

/** Only what changed, so the audit log shows just that. */
export function toUpdateRequestDto(values: RequestFormValues, request: RequestCard): UpdateRequestDto {
  const dto: UpdateRequestDto = {};
  if (values.project && values.project.id !== request.project.id) dto.projectId = values.project.id;
  if (values.title !== request.title) dto.title = values.title;
  for (const field of ["description", "moduleName", "requestedBy", "deadline"] as const) {
    const next = values[field] || null;
    if (next !== request[field]) dto[field] = next;
  }
  if (values.receivedOn !== request.receivedOn) dto.receivedOn = values.receivedOn;
  // Set by the status: only corrected while done, never cleared here.
  if (values.doneOn && values.doneOn !== request.doneOn) dto.doneOn = values.doneOn;
  return dto;
}
