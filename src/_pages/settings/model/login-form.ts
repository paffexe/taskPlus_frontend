import Joi from "joi";
import { newPasswordRule, usernameRule } from "@/shared/lib/credential-fields";
import type { Translator } from "@/shared/i18n";

/** An admin sets an employee's web login: login name + new password (typed twice). */
export type LoginFormValues = {
  username: string;
  password: string;
  confirmPassword: string;
};

export function toLoginFormValues(username: string | null): LoginFormValues {
  return { username: username ?? "", password: "", confirmPassword: "" };
}

export function createLoginFormSchema(t: Translator) {
  return Joi.object<LoginFormValues>({
    username: usernameRule(t),
    password: newPasswordRule(t).required(),
    confirmPassword: Joi.string()
      .required()
      .valid(Joi.ref("password"))
      .messages({
        "string.empty": t("settings.loginForm.parolniTakrorlang"),
        "any.required": t("settings.loginForm.parolniTakrorlang"),
        "any.only": t("settings.loginForm.parollarMosKelmadi"),
      }),
  });
}
