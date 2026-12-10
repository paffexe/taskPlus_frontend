import Joi from "joi";
import type { RequestCard } from "@/entities/change-request";
import type { PickedEmployee } from "@/entities/employee";
import type { PickedManager } from "@/entities/manager";
import type { PickedService } from "@/entities/service";
import { MONEY_PATTERN, type Currency } from "@/shared/lib/money";
import type { ConvertRequestDto } from "../api/request-mutations";
import { ORDER_NOTE_MAX_LENGTH, SHORT_TEXT_MAX_LENGTH } from "../config/limits";
import { FUTURE_DATE_TEXT, beforeDateText } from "./request-error";
import type { Translator } from "@/shared/i18n";

/** The order a request is turned into. */
export type ConvertFormValues = {
  service: PickedService | null;
  moduleName: string;
  /** Digits only. */
  agreedAmount: string;
  currency: Currency;
  manager: PickedManager | null;
  /** `null` = left to the server: the request's manager, or the order's once they left. */
  soldBy: PickedEmployee | null;
  /** Dates are "YYYY-MM-DD", "" for none. */
  agreedAt: string;
  startedAt: string;
  deadline: string;
  note: string;
  /** What the request's assignee does on the order. */
  partIds: number[];
};

/** Fields a server message can point at. */
export const CONVERT_FORM_FIELDS = [
  "service",
  "moduleName",
  "agreedAmount",
  "manager",
  "soldBy",
  "agreedAt",
  "startedAt",
  "deadline",
  "note",
  "partIds",
] as const satisfies readonly (keyof ConvertFormValues)[];

const picked = (message: string) =>
  Joi.object().unknown(true).required().messages({ "any.required": message, "object.base": message });

/** `withParts`: the assignee joins the order's team, so their parts are asked for. */
export const convertFormSchema = (t: Translator, withParts: boolean) =>
  Joi.object<ConvertFormValues>({
    service: picked(t("common.chooseService")),
    moduleName: Joi.string()
      .trim()
      .replace(/\s+/g, " ")
      .max(SHORT_TEXT_MAX_LENGTH)
      .required()
      .messages({
        "string.empty": t("changeRequests.convertForm.modulYokiIshNomini"),
        "string.max": t("changeRequests.convertForm.nomiBelgidanOshmasin", { shortTextMaxLength: SHORT_TEXT_MAX_LENGTH }),
      }),
    agreedAmount: Joi.string().pattern(MONEY_PATTERN).required().messages({
      "string.empty": t("changeRequests.convertForm.kelishilganSummaniKiriting"),
      "string.pattern.base": t("changeRequests.convertForm.summa1DanKatta"),
    }),
    currency: Joi.string().required(),
    manager: picked(t("changeRequests.convertForm.masulMenejerniTanlang")),
    soldBy: Joi.any(),
    agreedAt: Joi.string().required().messages({ "string.empty": t("changeRequests.convertForm.kelishilganSananiTanlang") }),
    startedAt: Joi.string().allow(""),
    deadline: Joi.string().allow(""),
    note: Joi.string()
      .allow("")
      .trim()
      .max(ORDER_NOTE_MAX_LENGTH)
      .messages({ "string.max": t("changeRequests.convertForm.izohBelgidanOshmasin", { orderNoteMaxLength: ORDER_NOTE_MAX_LENGTH }) }),
    partIds: withParts
      ? Joi.array().min(1).messages({ "array.min": t("changeRequests.convertForm.kamidaBittaQismTanlang") })
      : Joi.any(),
  });

/** The order's date rules (handoff §10): its start is still a plan, so it may be in the future. */
export function checkConvertDates(t: Translator, 
  values: ConvertFormValues,
  today: string,
): { field: "agreedAt" | "startedAt" | "deadline"; message: string } | null {
  if (values.agreedAt > today) return { field: "agreedAt", message: FUTURE_DATE_TEXT(t) };
  for (const field of ["startedAt", "deadline"] as const) {
    if (values[field] && values[field] < values.agreedAt) {
      return { field, message: beforeDateText(t, "agreedAt") };
    }
  }
  return null;
}

/** The same defaults the server would use, so the form shows them. */
export function convertFormValues(request: RequestCard, today: string): ConvertFormValues {
  // One who can't manage any more must be replaced.
  const manager = request.manager.active ? request.manager : null;
  return {
    service: null,
    moduleName: request.moduleName ?? request.title,
    agreedAmount: "",
    currency: "UZS",
    manager,
    soldBy: manager,
    agreedAt: today,
    startedAt: "",
    deadline: request.deadline && request.deadline >= today ? request.deadline : "",
    note: "",
    partIds: [],
  };
}

export function toConvertDto(
  values: ConvertFormValues,
  today: string,
  withParts: boolean,
): ConvertRequestDto {
  const dto: ConvertRequestDto = {
    serviceId: values.service!.id,
    moduleName: values.moduleName,
    agreedAmount: values.agreedAmount,
    currency: values.currency,
    managerId: values.manager!.id,
    deadline: values.deadline || null,
  };
  if (values.soldBy) dto.soldById = values.soldBy.id;
  // Not sent = today on the server.
  if (values.agreedAt !== today) dto.agreedAt = values.agreedAt;
  if (values.startedAt) dto.startedAt = values.startedAt;
  if (values.note) dto.note = values.note;
  if (withParts) dto.partIds = values.partIds;
  return dto;
}
