import Joi from "joi";
import type { ClientRef } from "@/entities/client";
import type { PickedManager } from "@/entities/manager";
import type { ProjectCard } from "@/entities/project";
import type { CreateProjectDto, UpdateProjectDto } from "../api/project-mutations";
import type { Translator } from "@/shared/i18n";

/** Backend limits (handoff §8). */
export const PROJECT_NAME_MAX_LENGTH = 200;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 2000;

export type ProjectFormValues = {
  /** Only when creating: a project never moves to another client. */
  client: ClientRef | null;
  name: string;
  description: string;
  /** Only when creating (changed later with its own dialog); `null` = the client's manager. */
  manager: PickedManager | null;
  /** `null` until the statuses load: then the default one. */
  statusId: number | null;
};

const ref = (message: string) =>
  Joi.object().unknown(true).required().messages({
    "any.required": message,
    "object.base": message,
  });

/** `creating`: the client and manager are asked too. */
export const projectFormSchema = (t: Translator, creating: boolean) =>
  Joi.object<ProjectFormValues>({
    client: creating ? ref(t("projects.projectForm.mijozniTanlang")) : Joi.any(),
    name: Joi.string()
      .trim()
      .replace(/\s+/g, " ")
      .max(PROJECT_NAME_MAX_LENGTH)
      .required()
      .messages({
        "string.empty": t("projects.projectForm.nominiKiriting"),
        "any.required": t("projects.projectForm.nominiKiriting"),
        "string.max": t("projects.projectForm.nomiBelgidanOshmasin", { projectNameMaxLength: PROJECT_NAME_MAX_LENGTH }),
      }),
    description: Joi.string()
      .allow("")
      .trim()
      .max(PROJECT_DESCRIPTION_MAX_LENGTH)
      .messages({ "string.max": t("projects.projectForm.tavsifBelgidanOshmasin", { projectDescriptionMaxLength: PROJECT_DESCRIPTION_MAX_LENGTH }) }),
    // Left empty, the backend gives the client's manager (or asks for one if it has none).
    manager: Joi.any(),
    statusId: Joi.number().allow(null),
  });

/** `client`: picked beforehand, with its manager (the project's default). */
export function newProjectFormValues(
  client: (ClientRef & { manager?: PickedManager | null }) | null = null,
): ProjectFormValues {
  const manager = client?.manager && client.manager.active !== false ? client.manager : null;
  return {
    client: client ? { id: client.id, name: client.name } : null,
    name: "",
    description: "",
    manager,
    statusId: null,
  };
}

export function toProjectFormValues(project: ProjectCard): ProjectFormValues {
  return {
    client: project.client,
    name: project.name,
    description: project.description ?? "",
    manager: project.manager,
    statusId: project.status.id,
  };
}

export function toCreateProjectDto(values: ProjectFormValues): CreateProjectDto {
  const dto: CreateProjectDto = { clientId: values.client!.id, name: values.name };
  if (values.description) dto.description = values.description;
  if (values.manager) dto.managerId = values.manager.id;
  if (values.statusId) dto.statusId = values.statusId;
  return dto;
}

/** Only what changed, so the audit log shows just that. */
export function toUpdateProjectDto(values: ProjectFormValues, project: ProjectCard): UpdateProjectDto {
  const dto: UpdateProjectDto = {};
  if (values.name !== project.name) dto.name = values.name;
  const description = values.description || null;
  if (description !== project.description) dto.description = description;
  if (values.statusId && values.statusId !== project.status.id) dto.statusId = values.statusId;
  return dto;
}
