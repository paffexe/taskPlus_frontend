import Joi from "joi";

export type PasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export const passwordFormDefaults: PasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export const PASSWORD_MIN_LENGTH = 8;

export const passwordFormSchema = Joi.object<PasswordFormValues>({
  currentPassword: Joi.string().required().messages({
    "string.empty": "Joriy parolni kiriting",
    "any.required": "Joriy parolni kiriting",
  }),
  newPassword: Joi.string()
    .min(PASSWORD_MIN_LENGTH)
    .max(128)
    .invalid(Joi.ref("currentPassword"))
    .required()
    .messages({
      "string.empty": "Yangi parolni kiriting",
      "any.required": "Yangi parolni kiriting",
      "string.min": `Parol kamida ${PASSWORD_MIN_LENGTH} ta belgidan iborat boʻlishi kerak`,
      "string.max": "Parol 128 belgidan oshmasligi kerak",
      "any.invalid": "Yangi parol joriy paroldan farq qilishi kerak",
    }),
  confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
    "string.empty": "Yangi parolni takrorlang",
    "any.required": "Yangi parolni takrorlang",
    "any.only": "Parollar mos kelmadi",
  }),
});
