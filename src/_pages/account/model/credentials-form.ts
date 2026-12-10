import Joi from "joi";
import { newPasswordRule, usernameRule } from "@/shared/lib/credential-fields";
import type { Translator } from "@/shared/i18n";

/**
 * PUT /users/me/credentials (handoff §6): the current password confirms the change; a new
 * username and/or a new password are optional, but at least one must change.
 */
export type CredentialsFormValues = {
  username: string;
  newPassword: string;
  confirmPassword: string;
  currentPassword: string;
};

export function toCredentialsFormValues(username: string): CredentialsFormValues {
  return { username, newPassword: "", confirmPassword: "", currentPassword: "" };
}

export function createCredentialsFormSchema(t: Translator) {
  return Joi.object<CredentialsFormValues>({
    // Stored lowercase by the backend; lowercasing here keeps the "changed?" check honest.
    username: usernameRule(t),
    newPassword: newPasswordRule(t)
      .allow("")
      .invalid(Joi.ref("currentPassword"))
      .messages({ "any.invalid": t("account.credentialsForm.yangiParolJoriyParoldan") }),
    // Must always equal the new password: required once a new password is typed, and empty
    // when it is empty (a filled "repeat" with an empty new password is a mistake too).
    confirmPassword: Joi.when("newPassword", {
      is: Joi.string().min(1),
      then: Joi.string()
        .required()
        .custom((value: string, helpers) => {
          const { newPassword } = helpers.state.ancestors[0] as CredentialsFormValues;
          return value === newPassword ? value : helpers.error("any.only");
        }),
      otherwise: Joi.string().valid(""),
    }).messages({
      "string.empty": t("account.credentialsForm.yangiParolniTakrorlang"),
      "any.required": t("account.credentialsForm.yangiParolniTakrorlang"),
      "any.only": t("account.credentialsForm.parollarMosKelmadi"),
    }),
    currentPassword: Joi.string().required().messages({
      "string.empty": t("account.credentialsForm.tasdiqlashUchunJoriyParolni"),
      "any.required": t("account.credentialsForm.tasdiqlashUchunJoriyParolni"),
    }),
  });
}
