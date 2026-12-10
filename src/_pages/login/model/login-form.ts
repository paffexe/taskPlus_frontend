import Joi from "joi";
import type { Translator } from "@/shared/i18n";

export type LoginFormValues = {
  username: string;
  password: string;
};

export const LOGIN_USERNAME_MAX_LENGTH = 50;
export const LOGIN_PASSWORD_MAX_LENGTH = 200;

export const loginFormDefaults: LoginFormValues = { username: "", password: "" };

/** Client-side checks only; the backend validates again (TZ §8.5: messages in Uzbek). */
export function createLoginFormSchema(t: Translator) {
  return Joi.object<LoginFormValues>({
    username: Joi.string().trim().max(LOGIN_USERNAME_MAX_LENGTH).required().messages({
      "string.empty": t("login.loginForm.loginniKiriting"),
      "any.required": t("login.loginForm.loginniKiriting"),
      "string.max": t("login.loginForm.loginBelgidanOshmasligiKerak", { loginUsernameMaxLength: LOGIN_USERNAME_MAX_LENGTH }),
    }),
    password: Joi.string().max(LOGIN_PASSWORD_MAX_LENGTH).required().messages({
      "string.empty": t("login.loginForm.parolniKiriting"),
      "any.required": t("login.loginForm.parolniKiriting"),
      "string.max": t("login.loginForm.parolBelgidanOshmasligiKerak", { loginPasswordMaxLength: LOGIN_PASSWORD_MAX_LENGTH }),
    }),
  });
}
