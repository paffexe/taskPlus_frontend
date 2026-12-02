import Joi from "joi";

export type LoginFormValues = {
  login: string;
  password: string;
};

export const loginFormDefaults: LoginFormValues = { login: "", password: "" };

/** Client-side checks only; the backend validates again (TZ §8.5: messages in Uzbek). */
export const loginFormSchema = Joi.object<LoginFormValues>({
  login: Joi.string().trim().max(64).required().messages({
    "string.empty": "Loginni kiriting",
    "any.required": "Loginni kiriting",
    "string.max": "Login 64 belgidan oshmasligi kerak",
  }),
  password: Joi.string().max(128).required().messages({
    "string.empty": "Parolni kiriting",
    "any.required": "Parolni kiriting",
    "string.max": "Parol 128 belgidan oshmasligi kerak",
  }),
});
