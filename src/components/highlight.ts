// Syntax highlighting for code blocks and the file viewer: a small in-house tokenizer, no dependency. Pure (no
// directive, no React), so a server can call it from `nish-ui/chat`. Every scanner moves forward on every step and
// looks for closers with indexOf from the current position, so the work is linear in the input. Unclosed strings
// and comments (a reply that is still streaming) run to the end of the input or the line instead of throwing.

/** What a piece of highlighted code is. `null` in a token means plain text. */
export type TokenKind =
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'function'
  | 'type'
  | 'operator'
  | 'punct'
  | 'tag'
  | 'attr'
  | 'meta'
  | 'inserted'
  | 'deleted';

/** One run of highlighted code: its kind (null for plain) and its text. The values joined give back the input. */
export interface HighlightToken {
  t: TokenKind | null;
  v: string;
}

/** Input longer than this many characters comes back as one plain token. */
export const HIGHLIGHT_MAX = 50_000;

/** The role classes for each token kind. Kinds not listed inherit the block's text color. */
export const HIGHLIGHT_CLASSES: Partial<Record<TokenKind, string>> = {
  keyword: 'text-th-accent',
  string: 'text-th-ok',
  number: 'text-th-warn',
  meta: 'text-th-warn',
  comment: 'text-th-hi3 italic',
  function: 'text-th-info',
  type: 'text-th-info',
  tag: 'text-th-info',
  attr: 'text-th-hi2',
  inserted: 'text-th-ok',
  deleted: 'text-th-loss',
};

type Family = 'c' | 'json' | 'python' | 'shell' | 'css' | 'markup' | 'yaml' | 'sql' | 'diff' | 'markdown';

interface CLang {
  family: 'c' | 'python' | 'shell' | 'sql' | 'css' | 'json';
  keywords: ReadonlySet<string>;
  types?: ReadonlySet<string>;
  /** Line comment starters. */
  line: readonly string[];
  /** Block comment open and close. */
  block?: readonly [string, string];
  /** Quote characters that open a string; backtick strings may span lines. */
  quotes: string;
  /** Identifiers that start with a capital letter count as types. */
  capTypes?: boolean;
  /** Case-insensitive keywords (SQL). */
  ci?: boolean;
  /** `$name` and `${...}` are attributes (shell variables). */
  vars?: boolean;
  /** `@name` is meta (decorators, at-rules). */
  at?: boolean;
  /** Python triple-quoted strings. */
  triple?: boolean;
}

const words = (s: string): ReadonlySet<string> => new Set(s.split(' '));

const JS_KEYWORDS = words(
  'abstract as async await break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in instanceof interface keyof let namespace new null of private protected public readonly return satisfies set static super switch this throw true try type typeof undefined var void while with yield',
);
const JS_TYPES = words('string number boolean any unknown never object symbol bigint void Array Promise Record Partial Readonly Map Set');
const PY_KEYWORDS = words(
  'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield match case self',
);
const PY_TYPES = words('int float str bool list dict set tuple bytes object type');
const SH_KEYWORDS = words(
  'if then else elif fi for in do done while until case esac function return exit local export readonly declare set unset source echo cd test true false',
);
const PS_KEYWORDS = words('if else elseif foreach for while do until switch function param return begin process end try catch finally throw trap break continue in');
const SQL_KEYWORDS = words(
  'select from where and or not insert into values update set delete create table index view drop alter add column primary key foreign references join left right inner outer full cross on as group by order having limit offset union all distinct case when then else end null is in like between exists default unique check with returning asc desc begin commit rollback transaction if replace',
);
const SQL_TYPES = words('int integer bigint smallint text varchar char boolean real float double numeric decimal date time timestamp blob json jsonb serial uuid');
const GO_KEYWORDS = words(
  'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false iota',
);
const GO_TYPES = words('int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 float32 float64 string bool byte rune error any');
const RUST_KEYWORDS = words(
  'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
);
const RUST_TYPES = words('i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Result Box');
const CSS_KEYWORDS = words('important inherit initial unset revert auto none');
const JSON_KEYWORDS = words('true false null');

const LANGS: Record<string, CLang> = {
  js: { family: 'c', keywords: JS_KEYWORDS, types: JS_TYPES, line: ['//'], block: ['/*', '*/'], quotes: '"\'`', capTypes: true, at: true },
  python: { family: 'python', keywords: PY_KEYWORDS, types: PY_TYPES, line: ['#'], quotes: '"\'', capTypes: true, at: true, triple: true },
  bash: { family: 'shell', keywords: SH_KEYWORDS, line: ['#'], quotes: '"\'', vars: true },
  powershell: { family: 'shell', keywords: PS_KEYWORDS, line: ['#'], block: ['<#', '#>'], quotes: '"\'', vars: true, ci: true },
  sql: { family: 'sql', keywords: SQL_KEYWORDS, types: SQL_TYPES, line: ['--'], block: ['/*', '*/'], quotes: '"\'`', ci: true },
  go: { family: 'c', keywords: GO_KEYWORDS, types: GO_TYPES, line: ['//'], block: ['/*', '*/'], quotes: '"\'`', capTypes: true },
  rust: { family: 'c', keywords: RUST_KEYWORDS, types: RUST_TYPES, line: ['//'], block: ['/*', '*/'], quotes: '"', capTypes: true },
  css: { family: 'css', keywords: CSS_KEYWORDS, line: [], block: ['/*', '*/'], quotes: '"\'', at: true },
  json: { family: 'json', keywords: JSON_KEYWORDS, line: ['//'], block: ['/*', '*/'], quotes: '"' },
};

const ALIASES: Record<string, string> = {
  ts: 'js', typescript: 'js', js: 'js', javascript: 'js', jsx: 'js', tsx: 'js', mjs: 'js', cjs: 'js', mts: 'js', cts: 'js',
  json: 'json', jsonc: 'json', json5: 'json',
  py: 'python', python: 'python', python3: 'python',
  bash: 'bash', sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', shellsession: 'bash',
  powershell: 'powershell', ps1: 'powershell', ps: 'powershell', pwsh: 'powershell',
  css: 'css', scss: 'css', less: 'css',
  html: 'markup', htm: 'markup', xml: 'markup', svg: 'markup', xhtml: 'markup', vue: 'markup',
  yaml: 'yaml', yml: 'yaml',
  sql: 'sql', postgres: 'sql', postgresql: 'sql', sqlite: 'sql', mysql: 'sql',
  go: 'go', golang: 'go',
  rust: 'rust', rs: 'rust',
  diff: 'diff', patch: 'diff',
  markdown: 'markdown', md: 'markdown',
};

/** The highlighter's name for a language word (`ts` → `js`, `yml` → `yaml`), or null when it is not known. */
export function highlightLanguage(lang: string): string | null {
  const key = String(lang ?? '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(ALIASES, key) ? ALIASES[key]! : null;
}

/** Splits code into tokens for `lang` (ts/js/tsx/jsx, json, python, bash/sh/powershell, css, html/xml, yaml, sql,
 *  go, rust, diff, markdown and their common aliases). Unknown languages and input over 50,000 characters come back
 *  as one plain token. Linear time; safe on partial input. */
export function highlightCode(lang: string, text: string): HighlightToken[] {
  const src = String(text ?? '');
  if (!src) return [];
  const name = highlightLanguage(lang);
  if (!name || src.length > HIGHLIGHT_MAX) return [{ t: null, v: src }];
  const out = new Out();
  const family: Family = name === 'markup' || name === 'yaml' || name === 'diff' || name === 'markdown' ? name : LANGS[name]!.family;
  if (family === 'markup') scanMarkup(src, out);
  else if (family === 'yaml') scanYaml(src, out);
  else if (family === 'diff') scanDiff(src, out);
  else if (family === 'markdown') scanMarkdown(src, out);
  else scanC(src, LANGS[name]!, out);
  return out.tokens;
}

/** Collects tokens, merging neighbours of the same kind. */
class Out {
  tokens: HighlightToken[] = [];
  push(t: TokenKind | null, v: string) {
    if (!v) return;
    const last = this.tokens[this.tokens.length - 1];
    if (last && last.t === t) last.v += v;
    else this.tokens.push({ t, v });
  }
}

const isIdStart = (c: string) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$' || c > '\u007f';
const isIdPart = (c: string) => isIdStart(c) || (c >= '0' && c <= '9');
const isDigit = (c: string) => c >= '0' && c <= '9';
const isSpace = (c: string) => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f' || c === '\v';
const OPERATORS = '+-*/%=<>!&|^~?:';
const PUNCT = '{}()[];,.';

/** The end of a string that opened at `start` with `quote`: past the closing quote, or the end of the line (or the
 *  input, for multi-line strings) when it never closes. Backslash escapes the next character. */
function stringEnd(src: string, start: number, quote: string, multiline: boolean): number {
  let i = start + quote.length;
  const n = src.length;
  while (i < n) {
    const c = src[i]!;
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (src.startsWith(quote, i)) return i + quote.length;
    if (c === '\n' && !multiline) return i;
    i++;
  }
  return n;
}

/** Past a number literal at `i` (decimal, hex, binary, exponents, underscores, a unit or suffix). */
function numberEnd(src: string, i: number): number {
  const n = src.length;
  let j = i;
  if (src[j] === '0' && (src[j + 1] === 'x' || src[j + 1] === 'X' || src[j + 1] === 'b' || src[j + 1] === 'B' || src[j + 1] === 'o')) j += 2;
  while (j < n && (isIdPart(src[j]!) || src[j] === '.' || ((src[j] === '+' || src[j] === '-') && (src[j - 1] === 'e' || src[j - 1] === 'E')))) {
    if (src[j] === '.' && !isDigit(src[j + 1] ?? '')) break;
    j++;
  }
  return j;
}

function scanC(src: string, lang: CLang, out: Out) {
  const n = src.length;
  let i = 0;
  /** In CSS, true inside a `{ }` declaration block, where `name:` is a property. */
  let depth = 0;
  while (i < n) {
    const c = src[i]!;
    if (isSpace(c)) {
      let j = i + 1;
      while (j < n && isSpace(src[j]!)) j++;
      out.push(null, src.slice(i, j));
      i = j;
      continue;
    }
    if (lang.block && src.startsWith(lang.block[0], i)) {
      const close = src.indexOf(lang.block[1], i + lang.block[0].length);
      const j = close < 0 ? n : close + lang.block[1].length;
      out.push('comment', src.slice(i, j));
      i = j;
      continue;
    }
    if (lang.line.some((l) => src.startsWith(l, i)) && !(lang.family === 'shell' && c === '#' && i > 0 && !isSpace(src[i - 1]!))) {
      const nl = src.indexOf('\n', i);
      const j = nl < 0 ? n : nl;
      out.push('comment', src.slice(i, j));
      i = j;
      continue;
    }
    if (lang.triple && (src.startsWith('"""', i) || src.startsWith("'''", i))) {
      const q = src.slice(i, i + 3);
      const close = src.indexOf(q, i + 3);
      const j = close < 0 ? n : close + 3;
      out.push('string', src.slice(i, j));
      i = j;
      continue;
    }
    if (lang.quotes.includes(c)) {
      const j = stringEnd(src, i, c, c === '`');
      const v = src.slice(i, j);
      // A JSON key ("name": ...) reads as an attribute.
      if (lang.family === 'json') {
        let k = j;
        while (k < n && (src[k] === ' ' || src[k] === '\t')) k++;
        out.push(src[k] === ':' ? 'attr' : 'string', v);
      } else out.push('string', v);
      i = j;
      continue;
    }
    if (lang.vars && c === '$') {
      let j = i + 1;
      if (src[j] === '{') {
        // Scans to the closing brace or the end of the line; every character scanned joins the token.
        while (j < n && src[j] !== '}' && src[j] !== '\n') j++;
        if (src[j] === '}') j++;
      } else while (j < n && (isIdPart(src[j]!) || src[j] === ':')) j++;
      if (j === i + 1 && j < n && '?#@*!0123456789'.includes(src[j]!)) j++;
      out.push('attr', src.slice(i, j));
      i = j;
      continue;
    }
    if (lang.at && c === '@' && isIdStart(src[i + 1] ?? '')) {
      let j = i + 1;
      while (j < n && (isIdPart(src[j]!) || src[j] === '-' || src[j] === '.')) j++;
      out.push(lang.family === 'css' ? 'keyword' : 'meta', src.slice(i, j));
      i = j;
      continue;
    }
    if (lang.family === 'css' && c === '#' && depth > 0) {
      let j = i + 1;
      while (j < n && isIdPart(src[j]!)) j++;
      out.push('number', src.slice(i, j));
      i = j;
      continue;
    }
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1] ?? '')) || (c === '-' && lang.family === 'json' && isDigit(src[i + 1] ?? ''))) {
      const j = numberEnd(src, c === '-' ? i + 1 : i);
      // A unit (px, %, em) stays part of the number in CSS.
      let k = j;
      if (lang.family === 'css' && src[k] === '%') k++;
      out.push('number', src.slice(i, k));
      i = k;
      continue;
    }
    if (isIdStart(c) || (lang.family === 'css' && c === '-' && isIdStart(src[i + 1] ?? ''))) {
      let j = i + 1;
      while (j < n && (isIdPart(src[j]!) || ((lang.family === 'css' || lang.family === 'shell') && src[j] === '-'))) j++;
      const word = src.slice(i, j);
      const key = lang.ci ? word.toLowerCase() : word;
      let k = j;
      while (k < n && (src[k] === ' ' || src[k] === '\t')) k++;
      let kind: TokenKind | null = null;
      if (lang.family === 'css') {
        if (depth > 0 && src[k] === ':') kind = 'attr';
        else if (depth > 0 && src[j] === '(') kind = 'function';
        else if (depth > 0 && lang.keywords.has(key)) kind = 'keyword';
        else if (depth === 0) kind = 'tag';
      } else if (lang.keywords.has(key)) kind = 'keyword';
      else if (lang.types?.has(key)) kind = 'type';
      else if (src[j] === '(' || (lang.keywords === RUST_KEYWORDS && src[j] === '!')) kind = 'function';
      else if (lang.capTypes && c >= 'A' && c <= 'Z') kind = 'type';
      out.push(kind, word);
      i = j;
      continue;
    }
    if (lang.family === 'css') {
      if (c === '{') depth++;
      else if (c === '}' && depth > 0) depth--;
    }
    if (OPERATORS.includes(c)) {
      let j = i + 1;
      while (j < n && j - i < 3 && OPERATORS.includes(src[j]!) && !(src[j] === '/' && (src[j + 1] === '/' || src[j + 1] === '*'))) j++;
      out.push('operator', src.slice(i, j));
      i = j;
      continue;
    }
    if (PUNCT.includes(c)) {
      out.push('punct', c);
      i++;
      continue;
    }
    out.push(null, c);
    i++;
  }
}

/** HTML and XML: comments, doctype, tags with their attributes and quoted values. Text between tags is plain. */
function scanMarkup(src: string, out: Out) {
  const n = src.length;
  let i = 0;
  while (i < n) {
    const lt = src.indexOf('<', i);
    if (lt < 0) {
      out.push(null, src.slice(i));
      return;
    }
    if (lt > i) out.push(null, src.slice(i, lt));
    i = lt;
    if (src.startsWith('<!--', i)) {
      const close = src.indexOf('-->', i + 4);
      const j = close < 0 ? n : close + 3;
      out.push('comment', src.slice(i, j));
      i = j;
      continue;
    }
    if (src.startsWith('<!', i) || src.startsWith('<?', i)) {
      const close = src.indexOf('>', i + 2);
      const j = close < 0 ? n : close + 1;
      out.push('meta', src.slice(i, j));
      i = j;
      continue;
    }
    const nameStart = src[i + 1] === '/' ? i + 2 : i + 1;
    if (!isIdStart(src[nameStart] ?? '')) {
      out.push(null, '<');
      i++;
      continue;
    }
    out.push('punct', src.slice(i, nameStart));
    let j = nameStart;
    while (j < n && (isIdPart(src[j]!) || src[j] === '-' || src[j] === ':' || src[j] === '.')) j++;
    out.push('tag', src.slice(nameStart, j));
    i = j;
    // Attributes up to the closing `>`.
    while (i < n && src[i] !== '>') {
      const c = src[i]!;
      if (isSpace(c)) {
        let k = i + 1;
        while (k < n && isSpace(src[k]!)) k++;
        out.push(null, src.slice(i, k));
        i = k;
      } else if (c === '"' || c === "'") {
        const close = src.indexOf(c, i + 1);
        const k = close < 0 ? n : close + 1;
        out.push('string', src.slice(i, k));
        i = k;
      } else if (c === '=') {
        out.push('operator', c);
        i++;
      } else if (c === '/' || c === '<') {
        out.push('punct', c);
        i++;
        if (c === '<') break;
      } else {
        let k = i + 1;
        while (k < n && !isSpace(src[k]!) && !'=>/<"\''.includes(src[k]!)) k++;
        out.push('attr', src.slice(i, k));
        i = k;
      }
    }
    if (src[i] === '>') {
      out.push('punct', '>');
      i++;
    }
  }
}

/** Walks the input line by line, calling `line` with each line's text (without the newline). */
function eachLine(src: string, out: Out, line: (text: string) => void) {
  let i = 0;
  const n = src.length;
  while (i <= n) {
    const nl = src.indexOf('\n', i);
    const end = nl < 0 ? n : nl;
    line(src.slice(i, end));
    if (nl < 0) break;
    out.push(null, '\n');
    i = nl + 1;
  }
}

function scanDiff(src: string, out: Out) {
  eachLine(src, out, (l) => {
    if (l.startsWith('+++') || l.startsWith('---') || l.startsWith('diff ') || l.startsWith('index ') || l.startsWith('@@')) out.push('meta', l);
    else if (l.startsWith('+')) out.push('inserted', l);
    else if (l.startsWith('-')) out.push('deleted', l);
    else out.push(null, l);
  });
}

const YAML_WORDS = words('true false null yes no on off True False Null TRUE FALSE NULL ~');

function yamlValue(v: string, out: Out) {
  const lead = v.length - v.trimStart().length;
  out.push(null, v.slice(0, lead));
  let rest = v.slice(lead);
  // A comment after the value.
  let hash = -1;
  for (let k = 0; k < rest.length; k++) {
    if (rest[k] === '#' && (k === 0 || rest[k - 1] === ' ')) {
      hash = k;
      break;
    }
  }
  const comment = hash >= 0 ? rest.slice(hash) : '';
  if (hash >= 0) rest = rest.slice(0, hash);
  const trimmed = rest.trimEnd();
  const tail = rest.slice(trimmed.length);
  if (!trimmed) out.push(null, rest);
  else if (trimmed[0] === '"' || trimmed[0] === "'") out.push('string', trimmed);
  else if (/^-?(?:\d[\d_]*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(trimmed)) out.push('number', trimmed);
  else if (YAML_WORDS.has(trimmed)) out.push('keyword', trimmed);
  else if (trimmed[0] === '&' || trimmed[0] === '*' || trimmed[0] === '!') out.push('meta', trimmed);
  else if (trimmed === '|' || trimmed === '>' || trimmed === '|-' || trimmed === '>-') out.push('operator', trimmed);
  else out.push('string', trimmed);
  out.push(null, tail);
  out.push('comment', comment);
}

function scanYaml(src: string, out: Out) {
  eachLine(src, out, (l) => {
    const lead = l.length - l.trimStart().length;
    let rest = l.slice(lead);
    out.push(null, l.slice(0, lead));
    if (rest.startsWith('#')) return out.push('comment', rest);
    if (rest === '---' || rest === '...') return out.push('meta', rest);
    while (rest.startsWith('- ') || rest === '-') {
      out.push('punct', '-');
      rest = rest.slice(1);
      const sp = rest.length - rest.trimStart().length;
      out.push(null, rest.slice(0, sp));
      rest = rest.slice(sp);
    }
    // `key: value`, the key unquoted or quoted.
    const colon = keyColon(rest);
    if (colon > 0) {
      out.push('attr', rest.slice(0, colon));
      out.push('punct', ':');
      yamlValue(rest.slice(colon + 1), out);
    } else yamlValue(rest, out);
  });
}

/** Where the colon after a YAML key is (followed by a space or the end of the line), or -1. */
function keyColon(s: string): number {
  let k = 0;
  if (s[0] === '"' || s[0] === "'") {
    const close = s.indexOf(s[0], 1);
    if (close < 0) return -1;
    k = close + 1;
    return s[k] === ':' && (k + 1 === s.length || s[k + 1] === ' ') ? k : -1;
  }
  for (; k < s.length; k++) {
    const c = s[k]!;
    if (c === '#' || c === '"' || c === "'" || c === '{' || c === '[') return -1;
    if (c === ':' && (k + 1 === s.length || s[k + 1] === ' ')) return k;
  }
  return -1;
}

/** Markdown source: headings, quotes, list markers, fences and their contents, inline code, emphasis markers and
 *  links. Shown as source, so nothing here renders. */
function scanMarkdown(src: string, out: Out) {
  let fence: string | null = null;
  eachLine(src, out, (l) => {
    const t = l.trimStart();
    const fm = /^(`{3,}|~{3,})/.exec(t);
    if (fence !== null) {
      if (fm && fm[1]![0] === fence[0] && fm[1]!.length >= fence.length && t.slice(fm[1]!.length).trim() === '') {
        fence = null;
        return out.push('meta', l);
      }
      return out.push('string', l);
    }
    if (fm) {
      fence = fm[1]!;
      return out.push('meta', l);
    }
    const lead = l.length - t.length;
    out.push(null, l.slice(0, lead));
    if (/^#{1,6}(?:\s|$)/.test(t)) return out.push('keyword', t);
    if (t.startsWith('>')) return out.push('comment', t);
    const li = /^(?:[-*+]|\d{1,9}[.)])(?=\s)/.exec(t);
    let rest = t;
    if (li) {
      out.push('punct', li[0]);
      rest = t.slice(li[0].length);
    }
    mdInline(rest, out);
  });
}

function mdInline(s: string, out: Out) {
  const n = s.length;
  let i = 0;
  let plain = 0;
  let linkMid = -2;
  let linkClose = -1;
  const flush = (to: number) => {
    if (to > plain) out.push(null, s.slice(plain, to));
  };
  while (i < n) {
    const c = s[i]!;
    if (c === '`') {
      const close = s.indexOf('`', i + 1);
      if (close > i) {
        flush(i);
        out.push('string', s.slice(i, close + 1));
        i = plain = close + 1;
        continue;
      }
    } else if (c === '*' || c === '_' || c === '~') {
      flush(i);
      let j = i + 1;
      while (j < n && s[j] === c) j++;
      out.push('operator', s.slice(i, j));
      i = plain = j;
      continue;
    } else if (c === '[' || (c === '!' && s[i + 1] === '[')) {
      // The next `](` and the `)` after it are found once and reused, so many `[` stay linear.
      if (linkMid !== -1 && linkMid < i) {
        linkMid = s.indexOf('](', i);
        linkClose = linkMid < 0 ? -1 : s.indexOf(')', linkMid + 2);
        // No `)` after it means no later link can close either.
        if (linkClose < 0) linkMid = -1;
      }
      const textEnd = linkMid;
      const close = linkClose;
      if (textEnd > i && close > textEnd) {
        flush(i);
        out.push('tag', s.slice(i, textEnd + 1));
        out.push('attr', s.slice(textEnd + 1, close + 1));
        i = plain = close + 1;
        continue;
      }
    }
    i++;
  }
  flush(n);
}
