#!/usr/bin/env node
/**
 * Finds interface text still written in the code instead of messages/uz.json.
 *
 *   node scripts/check-i18n.mjs <paths...>                 list findings, exit 1 if any
 *   node scripts/check-i18n.mjs --dump <paths...>          print every finding's text as JSON
 *   node scripts/check-i18n.mjs --baseline <file>          check that each text in <file> still
 *                                                          exists among the messages/uz.json values
 *
 * A heuristic, not a parser of meaning: it flags JSX text, and strings that contain an Uzbek
 * modifier letter (ʻ ʼ), a common Uzbek word, or start with a capitalized word. Mark a line
 * that must stay in code (a log text, a backend message compared against) with
 * `// i18n-ignore` on the line above.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const MODIFIER_LETTER = /[ʻʼ]/;
const UZBEK_WORD =
  /(^|[^\p{L}])(va|yoki|ta|uchun|bilan|emas|yoʻq|kiriting|tanlang|boʻlmaydi|qilindi|topilmadi)(?=[^\p{L}]|$)/iu;
const CAPITALIZED_WORD = /^\p{Lu}\p{Ll}/u;
const KEY_NAMES = new Set(["Enter", "Escape", "Tab", "Backspace", "Delete", "Home", "End"]);
const CLASS_HELPERS = new Set(["cn", "cva"]);
// Attributes that are always shown or read aloud: any letters in them are text.
const TEXT_ATTRIBUTES = new Set(["label", "placeholder", "aria-label", "title", "tooltip", "description", "alt"]);
// Lowercase text: two or more plain words ("barcha ruxsatlar"), or a word next to a
// placeholder ("${n} kun"), unless it reads as English or as a list of CSS classes.
const ENGLISH_WORDS = new Set(
  ("the is are was were be been must and or of to an has have had for not only used when " +
    "required already taken outside cannot can set by with same active should this that it " +
    "in on no if from as at use client server noopener noreferrer none auto default").split(" "),
);
const CLASS_WORDS = new Set(
  ("flex grid hidden block inline relative absolute fixed sticky static truncate contents " +
    "invisible visible italic underline uppercase lowercase capitalize shrink grow border " +
    "rounded shadow outline ring transition container isolate group peer").split(" "),
);
const CLASS_TOKEN =
  /\d|\[|[a-z]:[a-z]|^-?(flex|grid|text|bg|border|items|justify|gap|p[xytrbl]?|m[xytrbl]?|w|h|min|max|rounded|font|shadow|ring|outline|sr|overflow|inset|top|left|right|bottom|z|col|row|self|place|space|divide|transition|duration|ease|animate|cursor|select|pointer|opacity|leading|tracking|whitespace|line|aspect|object|fill|stroke|size|translate|scale|rotate|origin|data|aria|group|peer|has|not|last|first|tabular|decoration|underline|list|scroll|snap|touch|will|content|basis|order|auto|break|hyphens|align|float|clear|box|table|caption|from|via|to|fade|zoom|slide|in|out)-/;
const PLACEHOLDER = "\u0001";

// One lowercase word reads as Uzbek by its ending ("buyurtmalar", "mijozni", "barchasi").
const UZBEK_ENDING = /(lar|ni|dan|ga|da|si|ning|gan|moqda|gacha)$/;
const ENGLISH_ENDING =
  /(ular|ollar|olar|illar|ilar|mini|yoga|panda|agenda|basis|lambda|omega|media|warning|morning|evening|running|meaning|opening|planning|beginning|learning|scanning|cleaning)$/;
function isUzbekWord(word) {
  return word.length >= 3 && UZBEK_ENDING.test(word) && !ENGLISH_ENDING.test(word) && !ENGLISH_WORDS.has(word);
}

function isLowercaseText(text) {
  // An id or key built from a value ("${id}-reason", "${group}.own") is not text.
  if (/^(\$\{\}[-.][a-z]+)+$/i.test(text)) return false;
  const tokens = text.replaceAll("${}", PLACEHOLDER).split(/\s+/).filter(Boolean);
  const cleaned = tokens.map((tok) =>
    tok.replace(new RegExp(`^${PLACEHOLDER}-?`), "").replace(/^[("«“'.,;:!?]+|[)"»”'.,;:!?]+$/g, ""),
  );
  if (cleaned.some((tok) => !/^[\d.,–-]+$/.test(tok) && CLASS_TOKEN.test(tok))) return false;
  const words = cleaned.filter((tok) => /^[a-zʻʼ]{2,}$/.test(tok));
  if (words.some((w) => ENGLISH_WORDS.has(w)) || words.every((w) => CLASS_WORDS.has(w))) return false;
  const hasPlaceholder = tokens.some((tok) => tok.includes(PLACEHOLDER));
  if (words.length === 1 && cleaned.length === 1 && isUzbekWord(words[0])) return true;
  return words.length >= 2 || (hasPlaceholder && words.some((w) => w.length >= 3));
}

function looksLikeText(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  // A message key ("orders.status.NEW") is not text, whatever words it holds.
  if (/^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9_]+)+$/.test(trimmed)) return false;
  if (MODIFIER_LETTER.test(trimmed) || UZBEK_WORD.test(trimmed)) return true;
  if (KEY_NAMES.has(trimmed) || /^Arrow(Up|Down|Left|Right)$/.test(trimmed)) return false;
  // A path or identifier ("Asia/Tashkent", "SOME_KEY") has no spaces; a sentence may have "/".
  if (CAPITALIZED_WORD.test(trimmed)) return !(/[/_]/.test(trimmed) && !/\s/.test(trimmed));
  return isLowercaseText(trimmed);
}

function inTextAttribute(node) {
  const text = node.text.trim();
  if (!/\p{L}{1,}/u.test(text) || /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9_]+)+$/.test(text)) return false;
  let p = node.parent;
  while (p && (ts.isConditionalExpression(p) || ts.isParenthesizedExpression(p) || ts.isJsxExpression(p) || (ts.isBinaryExpression(p) && p.right === node))) {
    node = p;
    p = p.parent;
  }
  return !!p && ts.isJsxAttribute(p) && TEXT_ATTRIBUTES.has(p.name.getText());
}

function isSkippedPosition(node) {
  let child = node;
  let parent = node.parent;
  // A string inside a template or expression is judged by where the whole expression sits.
  while (parent && (ts.isTemplateSpan(parent) || ts.isTemplateExpression(parent))) {
    child = parent;
    parent = parent.parent;
  }
  if (!parent) return false;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) return true;
  if (ts.isExternalModuleReference(parent) || ts.isImportTypeNode?.(parent)) return true;
  if (ts.isLiteralTypeNode(parent)) return true;
  if (ts.isPropertyAssignment(parent) && parent.name === child) return true;
  if (ts.isPropertySignature(parent) && parent.name === child) return true;
  if (ts.isEnumMember(parent) && parent.name === child) return true;
  if (ts.isExpressionStatement(parent) && ts.isSourceFile(parent.parent)) return true; // "use client"
  // Compared against (a backend message, a key name): never shown.
  if (ts.isCaseClause(parent)) return true;
  if (ts.isBinaryExpression(parent)) {
    const op = parent.operatorToken.kind;
    const K = ts.SyntaxKind;
    if ([K.EqualsEqualsEqualsToken, K.ExclamationEqualsEqualsToken, K.EqualsEqualsToken, K.ExclamationEqualsToken].includes(op)) {
      return true;
    }
  }
  // className="…" or className={cn("…")}
  for (let p = parent; p; p = p.parent) {
    if (ts.isJsxAttribute(p)) return p.name.getText() === "className";
    if (ts.isCallExpression(p) && ts.isIdentifier(p.expression) && CLASS_HELPERS.has(p.expression.text)) {
      return true;
    }
    if (ts.isStatement(p) || ts.isSourceFile(p)) break;
  }
  return false;
}

/**
 * The untranslated nodes of a parsed file.
 * @returns {{ node: ts.Node, line: number, text: string }[]}
 */
export function findUntranslatedNodes(sf) {
  const lines = sf.text.split("\n");
  const ignored = (line) => line > 1 && lines[line - 2].trim() === "// i18n-ignore";
  const findings = [];

  const report = (node, text) => {
    const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
    if (!ignored(line)) findings.push({ node, line, text: text.trim().replace(/\s+/g, " ") });
  };

  const visit = (node) => {
    if (ts.isJsxText(node)) {
      if (/\p{L}/u.test(node.text)) report(node, node.text);
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if ((looksLikeText(node.text) || inTextAttribute(node)) && !isSkippedPosition(node)) report(node, node.text);
    } else if (ts.isTemplateExpression(node)) {
      const parts = [node.head.text, ...node.templateSpans.map((s) => s.literal.text)];
      const whole = parts.join("${}");
      if (parts.some(looksLikeText) || looksLikeText(whole)) {
        if (!isSkippedPosition(node)) report(node, whole);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return findings;
}

/** @returns {{ line: number, text: string }[]} */
export function findUntranslated(source, fileName) {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
  return findUntranslatedNodes(sf).map(({ line, text }) => ({ line, text }));
}

function listFiles(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return /\.tsx?$/.test(target) && !/\.test\./.test(target) ? [target] : [];
  return fs
    .readdirSync(target)
    .filter((name) => name !== "node_modules" && !name.startsWith("."))
    .flatMap((name) => listFiles(path.join(target, name)));
}

const normalize = (text) =>
  text.replace(/\$\{[^}]*\}/g, "{}").replace(/\{[^{}]*\}/g, "{}").replace(/\s+/g, " ").trim();

function flatValues(value) {
  if (typeof value === "string") return [value];
  return Object.values(value ?? {}).flatMap(flatValues);
}

function main(argv) {
  const dump = argv.includes("--dump");
  const baselineAt = argv.indexOf("--baseline");

  if (baselineAt !== -1) {
    const baseline = JSON.parse(fs.readFileSync(argv[baselineAt + 1], "utf8"));
    const messages = JSON.parse(fs.readFileSync("messages/uz.json", "utf8"));
    const known = new Set(flatValues(messages).map(normalize));
    const missing = [...new Set(baseline)].filter((text) => !known.has(normalize(text)));
    for (const text of missing) console.log(`missing: ${text}`);
    console.log(`${missing.length} of ${new Set(baseline).size} baseline texts not found in messages/uz.json`);
    return missing.length ? 1 : 0;
  }

  const targets = argv.filter((a) => !a.startsWith("--"));
  const files = (targets.length ? targets : ["src", "app"]).flatMap(listFiles);
  const all = files.flatMap((file) =>
    findUntranslated(fs.readFileSync(file, "utf8"), file).map((f) => ({ file, ...f })),
  );

  if (dump) {
    console.log(JSON.stringify(all.map((f) => f.text), null, 2));
    return 0;
  }
  for (const f of all) console.log(`${f.file}:${f.line}  ${f.text}`);
  console.log(all.length ? `\n${all.length} untranslated texts` : "No untranslated text found");
  return all.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  process.exit(main(process.argv.slice(2)));
}
