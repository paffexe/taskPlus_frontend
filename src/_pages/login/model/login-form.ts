import Joi from "joi";

export type LoginFormValues = {
  username: string;
  password: string;
};

export const loginFormDefaults: LoginFormValues = { username: "", password: "" };

/** Client-side checks only; the backend validates again (TZ §8.5: messages in Uzbek). */
export const loginFormSchema = Joi.object<LoginFormValues>({
  username: Joi.string().trim().max(50).required().messages({
    "string.empty": "Loginni kiriting",
    "any.required": "Loginni kiriting",
    "string.max": "Login 50 belgidan oshmasligi kerak",
  }),
  password: Joi.string().max(200).required().messages({
    "string.empty": "Parolni kiriting",
    "any.required": "Parolni kiriting",
    "string.max": "Parol 200 belgidan oshmasligi kerak",
  }),
});
