import type { ZxcvbnFactory } from "@zxcvbn-ts/core";
import type { MessageKey, Translator } from "@/shared/i18n";

/**
 * Client copy of the backend's password strength rule (backend
 * `src/common/utils/password-strength.ts`): same zxcvbn-ts versions, options, user inputs,
 * threshold and messages, so the meter agrees with what the server accepts. The backend
 * still checks every password; this is only feedback while typing.
 */
export const MIN_PASSWORD_SCORE = 3;

/** Backend password limits: at least 8 characters, at most 72 bytes (bcrypt reads no more). */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

const utf8 = new TextEncoder();

export function passwordByteLength(password: string): number {
  return utf8.encode(password).length;
}

/** zxcvbn score: 0 (very weak) … 4 (very strong). */
export type PasswordScore = 0 | 1 | 2 | 3 | 4;

export type PasswordStrength = {
  score: PasswordScore;
  ok: boolean;
  /** The backend's exact English message for a weak password (translated in the UI). */
  weakMessage: string | null;
};

export type PasswordStrengthChecker = (
  password: string,
  userInputs: readonly (string | null | undefined)[],
) => PasswordStrength;

// i18n-ignore
const WEAK = "Password is too weak";
// i18n-ignore
const COMMON = "Password is too weak: it is a commonly used password";
// i18n-ignore
const SIMILAR_TO_COMMON = "Password is too weak: it is similar to a commonly used password";
// i18n-ignore
const USER_INPUTS = "Password is too weak: it contains the name or username";
// i18n-ignore
const KEYBOARD = "Password is too weak: it uses a keyboard pattern";
// i18n-ignore
const REPEAT = "Password is too weak: it repeats characters or patterns";
// i18n-ignore
const SEQUENCE = "Password is too weak: it uses a sequence like abc or 123";
// i18n-ignore
const DATE = "Password is too weak: it contains a date or year";
// i18n-ignore
const WORD = "Password is too weak: it is a single word or name";

/** Uzbek text for each message the backend can send for a weak password (400). */
const WEAK_MESSAGES_UZ: Record<string, MessageKey> = {
  [WEAK]: "shared.passwordStrength.weak",
  [COMMON]: "shared.passwordStrength.common",
  [SIMILAR_TO_COMMON]: "shared.passwordStrength.similarToCommon",
  [USER_INPUTS]: "shared.passwordStrength.userInputs",
  [KEYBOARD]: "shared.passwordStrength.keyboard",
  [REPEAT]: "shared.passwordStrength.repeat",
  [SEQUENCE]: "shared.passwordStrength.sequence",
  [DATE]: "shared.passwordStrength.date",
  [WORD]: "shared.passwordStrength.word",
};

/** True for one of the backend's "Password is too weak…" messages. */
export function isWeakPasswordMessage(message: string): boolean {
  return message in WEAK_MESSAGES_UZ;
}

/** Uzbek text for a "Password is too weak…" message (any other text → the general one). */
export function translateWeakPasswordMessage(t: Translator, message: string): string {
  return t(WEAK_MESSAGES_UZ[message] ?? WEAK_MESSAGES_UZ[WEAK]);
}

/** zxcvbn warning key (no translations loaded, so it returns keys) → backend message. */
const MESSAGE_BY_WARNING: Record<string, string> = {
  topTen: COMMON,
  topHundred: COMMON,
  common: COMMON,
  pwned: COMMON,
  similarToCommon: SIMILAR_TO_COMMON,
  userInputs: USER_INPUTS,
  straightRow: KEYBOARD,
  keyPattern: KEYBOARD,
  simpleRepeat: REPEAT,
  extendedRepeat: REPEAT,
  sequences: SEQUENCE,
  recentYears: DATE,
  dates: DATE,
  wordByItself: WORD,
  namesByThemselves: WORD,
  commonNames: WORD,
};

function createChecker(zxcvbn: ZxcvbnFactory): PasswordStrengthChecker {
  return (password, userInputs) => {
    const inputs = userInputs
      .filter((value): value is string => typeof value === "string" && value.trim() !== "")
      .flatMap((value) => [value, ...value.split(/[\s._-]+/)])
      .filter((value) => value.length >= 3)
      .map((value) => value.toLowerCase());
    const result = zxcvbn.check(password, inputs);
    const ok = result.score >= MIN_PASSWORD_SCORE;
    const warning = result.feedback.warning;
    return {
      score: result.score,
      ok,
      weakMessage: ok ? null : ((warning && MESSAGE_BY_WARNING[warning]) ?? WEAK),
    };
  };
}

let checker: Promise<PasswordStrengthChecker> | undefined;

/**
 * Loads zxcvbn-ts and its dictionaries (a few hundred KB) on first use, in their own chunk,
 * so pages without a password field don't download them.
 */
export function loadPasswordStrengthChecker(): Promise<PasswordStrengthChecker> {
  checker ??= Promise.all([
    import("@zxcvbn-ts/core"),
    import("@zxcvbn-ts/language-common"),
    import("@zxcvbn-ts/language-en"),
  ])
    .then(([core, common, english]) =>
      createChecker(
        new core.ZxcvbnFactory({
          graphs: common.adjacencyGraphs,
          dictionary: { ...common.dictionary, ...english.dictionary },
          useLevenshteinDistance: true,
        }),
      ),
    )
    .catch((error: unknown) => {
      checker = undefined; // let the next attempt retry
      throw error;
    });
  return checker;
}
