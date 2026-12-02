import Joi from "joi";

export type LoginFormValues = {
  username: string;
  password: string;
};

export const LOGIN_USERNAME_MAX_LENGTH = 50;
export const LOGIN_PASSWORD_MAX_LENGTH = 200;

export const loginFormDefaults: LoginFormValues = { username: "", password: "" };

/** Client-side checks only; the backend validates again (TZ §8.5: messages in Uzbek). */
export const loginFormSchema = Joi.object<LoginFormValues>({
  username: Joi.string().trim().max(LOGIN_USERNAME_MAX_LENGTH).required().messages({
    "string.empty": "Loginni kiriting",
    "any.required": "Loginni kiriting",
    "string.max": `Login ${LOGIN_USERNAME_MAX_LENGTH} belgidan oshmasligi kerak`,
  }),
  password: Joi.string().max(LOGIN_PASSWORD_MAX_LENGTH).required().messages({
    "string.empty": "Parolni kiriting",
    "any.required": "Parolni kiriting",
    "string.max": `Parol ${LOGIN_PASSWORD_MAX_LENGTH} belgidan oshmasligi kerak`,
  }),
});
