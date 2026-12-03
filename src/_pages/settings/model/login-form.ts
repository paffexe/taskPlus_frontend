import Joi from "joi";
import { newPasswordRule, usernameRule } from "@/shared/lib/credential-fields";

/** An admin sets an employee's web login: login name + new password (typed twice). */
export type LoginFormValues = {
  username: string;
  password: string;
  confirmPassword: string;
};

export function toLoginFormValues(username: string | null): LoginFormValues {
  return { username: username ?? "", password: "", confirmPassword: "" };
}

export const loginFormSchema = Joi.object<LoginFormValues>({
  username: usernameRule(),
  password: newPasswordRule().required(),
  confirmPassword: Joi.string()
    .required()
    .valid(Joi.ref("password"))
    .messages({
      "string.empty": "Parolni takrorlang",
      "any.required": "Parolni takrorlang",
      "any.only": "Parollar mos kelmadi",
    }),
});
