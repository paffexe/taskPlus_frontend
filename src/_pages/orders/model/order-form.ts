import Joi from "joi";
import type { PickedEmployee } from "@/entities/employee";
import type { PickedManager } from "@/entities/manager";
import type { OrderCard, WorkType } from "@/entities/order";
import type { PickedProject } from "@/entities/project";
import type { PickedService } from "@/entities/service";
import { MONEY_PATTERN, type Currency } from "@/shared/lib/money";
import type { CreateOrderDto, UpdateOrderDto } from "../api/order-mutations";
import type { OrderDateField } from "./order-error";
import type { Translator } from "@/shared/i18n";

/** Backend limits (handoff §10). */
export const MODULE_NAME_MAX_LENGTH = 200;
export const NOTE_MAX_LENGTH = 2000;

export type OrderFormValues = {
  project: PickedProject | null;
  service: PickedService | null;
  workType: WorkType;
  moduleName: string;
  /** Digits only; "" when not known yet. Hidden without `orders.read_amounts`. */
  agreedAmount: string;
  currency: Currency;
  soldBy: PickedEmployee | null;
  /** Only when creating; `null` = the project's manager. */
  manager: PickedManager | null;
  /** Dates are "YYYY-MM-DD", "" for none. */
  agreedAt: string;
  startedAt: string;
  deadline: string;
  deliveredAt: string;
  acceptedAt: string;
  note: string;
};

const ref = (message: string) =>
  Joi.object().unknown(true).required().messages({
    "any.required": message,
    "object.base": message,
  });

/** `withAmount`: the user sees (and must give) the amount. */
export const orderFormSchema = (t: Translator, withAmount: boolean) =>
  Joi.object<OrderFormValues>({
    project: ref(t("common.chooseProject")),
    service: ref(t("common.chooseService")),
    workType: Joi.string().required(),
    moduleName: Joi.string()
      .trim()
      .replace(/\s+/g, " ")
      .max(MODULE_NAME_MAX_LENGTH)
      .required()
      .messages({
        "string.empty": t("orders.orderForm.modulYokiIshNomini"),
        "any.required": t("orders.orderForm.modulYokiIshNomini"),
        "string.max": t("orders.orderForm.nomiBelgidanOshmasin", { moduleNameMaxLength: MODULE_NAME_MAX_LENGTH }),
      }),
    agreedAmount: withAmount
      ? Joi.string().pattern(MONEY_PATTERN).required().messages({
          "string.empty": t("orders.orderForm.kelishilganSummaniKiriting"),
          "any.required": t("orders.orderForm.kelishilganSummaniKiriting"),
          "string.pattern.base": t("orders.orderForm.summa1DanKatta"),
        })
      : Joi.any(),
    currency: Joi.string().required(),
    soldBy: ref(t("orders.orderForm.sotganXodimniTanlang")),
    manager: Joi.any(),
    agreedAt: Joi.string().required().messages({
      "string.empty": t("orders.orderForm.kelishilganSananiTanlang"),
      "any.required": t("orders.orderForm.kelishilganSananiTanlang"),
    }),
    startedAt: Joi.string().allow(""),
    deadline: Joi.string().allow(""),
    deliveredAt: Joi.string().allow(""),
    acceptedAt: Joi.string().allow(""),
    note: Joi.string()
      .allow("")
      .trim()
      .max(NOTE_MAX_LENGTH)
      .messages({ "string.max": t("orders.orderForm.izohBelgidanOshmasin", { noteMaxLength: NOTE_MAX_LENGTH }) }),
  });

/**
 * The date rules the backend checks (handoff §10), checked before sending: what already
 * happened can't be in the future, and the dates keep their order. While the order is new
 * (`startPlanned`), its start date is a plan and may be in the future.
 */
export function checkOrderDates(t: Translator, 
  values: OrderFormValues,
  today: string,
  startPlanned: boolean,
): { field: OrderDateField; message: string } | null {
  const past: OrderDateField[] = ["agreedAt", "deliveredAt", "acceptedAt"];
  if (!startPlanned) past.push("startedAt");
  for (const field of past) {
    if (values[field] && values[field] > today) {
      return { field, message: t("orders.orderForm.kelajakdagiSanaBolmaydi") };
    }
  }
  const order: [OrderDateField, OrderDateField, string][] = [
    ["startedAt", "agreedAt", t("orders.orderForm.kelishilganSanadanOldinBolmaydi")],
    ["deadline", "agreedAt", t("orders.orderForm.kelishilganSanadanOldinBolmaydi")],
    ["deliveredAt", "agreedAt", t("orders.orderForm.kelishilganSanadanOldinBolmaydi")],
    ["deliveredAt", "startedAt", t("orders.orderForm.boshlanganSanadanOldinBolmaydi")],
    ["acceptedAt", "deliveredAt", t("orders.orderForm.topshirilganSanadanOldinBolmaydi")],
  ];
  for (const [field, other, message] of order) {
    if (values[field] && values[other] && values[field] < values[other]) {
      return { field, message };
    }
  }
  return null;
}

/** Defaults for a new order; `project`: picked beforehand (a project's "Yangi buyurtma"). */
export function newOrderFormValues(
  today: string,
  project: PickedProject | null = null,
): OrderFormValues {
  return {
    project,
    service: null,
    workType: "NEW_MODULE",
    moduleName: "",
    agreedAmount: "",
    currency: "UZS",
    soldBy: null,
    manager: null,
    agreedAt: today,
    startedAt: "",
    deadline: "",
    deliveredAt: "",
    acceptedAt: "",
    note: "",
  };
}

export function toOrderFormValues(order: OrderCard): OrderFormValues {
  return {
    project: { id: order.project.id, name: order.project.name, client: order.client },
    service: { id: order.service.id, name: order.service.name },
    workType: order.workType,
    moduleName: order.moduleName,
    agreedAmount: order.agreedAmount ?? "",
    currency: order.currency ?? "UZS",
    soldBy: order.soldBy,
    manager: order.manager,
    agreedAt: order.agreedAt,
    startedAt: order.startedAt ?? "",
    deadline: order.deadline ?? "",
    deliveredAt: order.deliveredAt ?? "",
    acceptedAt: order.acceptedAt ?? "",
    note: order.note ?? "",
  };
}

export function toCreateOrderDto(values: OrderFormValues, today: string): CreateOrderDto {
  const dto: CreateOrderDto = {
    projectId: values.project!.id,
    serviceId: values.service!.id,
    workType: values.workType,
    moduleName: values.moduleName,
    soldById: values.soldBy!.id,
    agreedAmount: values.agreedAmount,
    currency: values.currency,
  };
  if (values.manager) dto.managerId = values.manager.id;
  // Not sent = today on the server.
  if (values.agreedAt && values.agreedAt !== today) dto.agreedAt = values.agreedAt;
  if (values.startedAt) dto.startedAt = values.startedAt;
  if (values.deadline) dto.deadline = values.deadline;
  if (values.note) dto.note = values.note;
  return dto;
}

/** Only what changed, so the audit log shows just that. */
export function toUpdateOrderDto(
  values: OrderFormValues,
  order: OrderCard,
  withAmount: boolean,
): UpdateOrderDto {
  const dto: UpdateOrderDto = {};
  if (values.project && values.project.id !== order.project.id) dto.projectId = values.project.id;
  if (values.service && values.service.id !== order.service.id) dto.serviceId = values.service.id;
  if (values.workType !== order.workType) dto.workType = values.workType;
  if (values.moduleName !== order.moduleName) dto.moduleName = values.moduleName;
  if (values.soldBy && values.soldBy.id !== order.soldBy.id) dto.soldById = values.soldBy.id;
  if (
    withAmount &&
    (values.agreedAmount !== order.agreedAmount || values.currency !== order.currency)
  ) {
    // They go together.
    dto.agreedAmount = values.agreedAmount;
    dto.currency = values.currency;
  }
  if (values.agreedAt !== order.agreedAt) dto.agreedAt = values.agreedAt;
  if ((values.startedAt || null) !== order.startedAt) dto.startedAt = values.startedAt || null;
  if ((values.deadline || null) !== order.deadline) dto.deadline = values.deadline || null;
  // Set by the status: only corrected while set, never cleared here.
  if (values.deliveredAt && values.deliveredAt !== order.deliveredAt) {
    dto.deliveredAt = values.deliveredAt;
  }
  if (values.acceptedAt && values.acceptedAt !== order.acceptedAt) {
    dto.acceptedAt = values.acceptedAt;
  }
  if ((values.note || null) !== order.note) dto.note = values.note || null;
  return dto;
}
