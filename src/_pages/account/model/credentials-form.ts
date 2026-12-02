import Joi from "joi";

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

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 50;
export const PASSWORD_MIN_LENGTH = 8;
/** The backend hashes passwords with bcrypt, which reads at most 72 bytes. */
const PASSWORD_MAX_BYTES = 72;

const utf8 = new TextEncoder();

export const credentialsFormSchema = Joi.object<CredentialsFormValues>({
  // Stored lowercase by the backend; lowercasing here keeps the "changed?" check honest.
  username: Joi.string()
    .trim()
    .lowercase()
    .min(USERNAME_MIN_LENGTH)
    .max(USERNAME_MAX_LENGTH)
    .pattern(/^[a-z0-9._-]+$/)
    .required()
    .messages({
      "string.empty": "Loginni kiriting",
      "any.required": "Loginni kiriting",
      "string.min": `Login kamida ${USERNAME_MIN_LENGTH} ta belgidan iborat boʻlishi kerak`,
      "string.max": `Login ${USERNAME_MAX_LENGTH} belgidan oshmasligi kerak`,
      "string.pattern.base": "Faqat lotin harflari, raqamlar va . _ - belgilari",
    }),
  newPassword: Joi.string()
    .allow("")
    .min(PASSWORD_MIN_LENGTH)
    .custom((value: string, helpers) =>
      utf8.encode(value).length > PASSWORD_MAX_BYTES ? helpers.error("string.maxBytes") : value,
    )
    .invalid(Joi.ref("currentPassword"))
    .messages({
      "string.min": `Parol kamida ${PASSWORD_MIN_LENGTH} ta belgidan iborat boʻlishi kerak`,
      "string.maxBytes": "Parol juda uzun",
      "any.invalid": "Yangi parol joriy paroldan farq qilishi kerak",
    }),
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
    "string.empty": "Yangi parolni takrorlang",
    "any.required": "Yangi parolni takrorlang",
    "any.only": "Parollar mos kelmadi",
  }),
  currentPassword: Joi.string().required().messages({
    "string.empty": "Tasdiqlash uchun joriy parolni kiriting",
    "any.required": "Tasdiqlash uchun joriy parolni kiriting",
  }),
});
