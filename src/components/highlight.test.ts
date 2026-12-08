import { describe, expect, it } from 'vitest';
import { HIGHLIGHT_CLASSES, HIGHLIGHT_MAX, highlightCode, highlightLanguage, type HighlightToken, type TokenKind } from './highlight';

const join = (tokens: HighlightToken[]) => tokens.map((t) => t.v).join('');
const kinds = (tokens: HighlightToken[], kind: TokenKind) => tokens.filter((t) => t.t === kind).map((t) => t.v);

describe('highlightCode', () => {
  it('round-trips the input for every language', () => {
    const src = 'const a = "x" // c\n/* b */ fn(1)\n<div a="1">t</div>\n- k: v\n+ y\n# h `c` [l](u)';
    for (const lang of ['ts', 'json', 'python', 'bash', 'powershell', 'css', 'html', 'yaml', 'sql', 'go', 'rust', 'diff', 'md', 'nope']) {
      expect(join(highlightCode(lang, src)), lang).toBe(src);
    }
  });

  it('tokenizes TypeScript', () => {
    const t = highlightCode('ts', 'export const n: number = 42; // done\nfunction greet(name: string) { return `hi ${name}`; }\nnew Map<string, Thing>()');
    expect(kinds(t, 'keyword')).toEqual(expect.arrayContaining(['export', 'const', 'function', 'return', 'new']));
    expect(kinds(t, 'number')).toContain('42');
    expect(kinds(t, 'comment')).toContain('// done');
    expect(kinds(t, 'function')).toContain('greet');
    expect(kinds(t, 'type')).toEqual(expect.arrayContaining(['number', 'string', 'Thing']));
    expect(kinds(t, 'string')).toContain('`hi ${name}`');
  });

  it('tokenizes JSON keys as attributes and values as strings, numbers and keywords', () => {
    const t = highlightCode('json', '{"name": "nish", "n": -1.5e3, "ok": true, "x": null}');
    expect(kinds(t, 'attr')).toEqual(['"name"', '"n"', '"ok"', '"x"']);
    expect(kinds(t, 'string')).toEqual(['"nish"']);
    expect(kinds(t, 'number')).toEqual(['-1.5e3']);
    expect(kinds(t, 'keyword')).toEqual(['true', 'null']);
  });

  it('tokenizes Python, with triple-quoted strings and decorators', () => {
    const t = highlightCode('python', '@cache\ndef f(x):\n    """doc\n    more"""\n    return None  # nothing');
    expect(kinds(t, 'meta')).toEqual(['@cache']);
    expect(kinds(t, 'keyword')).toEqual(expect.arrayContaining(['def', 'return', 'None']));
    expect(kinds(t, 'function')).toContain('f');
    expect(kinds(t, 'string')).toEqual(['"""doc\n    more"""']);
    expect(kinds(t, 'comment')).toEqual(['# nothing']);
  });

  it('tokenizes bash, with variables and a # inside a word', () => {
    const t = highlightCode('bash', 'if [ -n "$HOME" ]; then echo ${USER} a#b; fi # end');
    expect(kinds(t, 'keyword')).toEqual(expect.arrayContaining(['if', 'then', 'echo', 'fi']));
    expect(kinds(t, 'string')).toEqual(['"$HOME"']);
    expect(kinds(t, 'attr')).toEqual(['${USER}']);
    expect(kinds(t, 'comment')).toEqual(['# end']);
  });

  it('tokenizes a diff by line', () => {
    const t = highlightCode('diff', 'diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old\n+new\n same');
    expect(kinds(t, 'meta')).toEqual(['diff --git a/x b/x', '--- a/x', '+++ b/x', '@@ -1 +1 @@']);
    expect(kinds(t, 'deleted')).toEqual(['-old']);
    expect(kinds(t, 'inserted')).toEqual(['+new']);
  });

  it('tokenizes HTML as tags and attributes and never as markup', () => {
    const t = highlightCode('html', '<!-- c --><a href="x" onclick=\'y\'>t</a>');
    expect(kinds(t, 'comment')).toEqual(['<!-- c -->']);
    expect(kinds(t, 'tag')).toEqual(['a', 'a']);
    expect(kinds(t, 'attr')).toEqual(['href', 'onclick']);
    expect(kinds(t, 'string')).toEqual(['"x"', "'y'"]);
  });

  it('is safe on partial input: unclosed strings and comments run to the end', () => {
    expect(highlightCode('ts', 'const s = "abc')).toEqual(expect.arrayContaining([{ t: 'string', v: '"abc' }]));
    expect(highlightCode('ts', 'a /* open')).toEqual(expect.arrayContaining([{ t: 'comment', v: '/* open' }]));
    expect(join(highlightCode('html', '<div class="x'))).toBe('<div class="x');
    expect(join(highlightCode('python', 'x = """open'))).toBe('x = """open');
  });

  it('returns one plain token for unknown languages, and nothing for empty input', () => {
    expect(highlightCode('brainfuck', '+-<>')).toEqual([{ t: null, v: '+-<>' }]);
    expect(highlightCode('ts', '')).toEqual([]);
  });

  it('returns one plain token over the size cap', () => {
    const big = 'const a = 1;\n'.repeat(Math.ceil((HIGHLIGHT_MAX + 1) / 13));
    expect(big.length).toBeGreaterThan(HIGHLIGHT_MAX);
    expect(highlightCode('ts', big)).toEqual([{ t: null, v: big }]);
  });

  it('stays linear on hostile input', () => {
    const cases: [string, string][] = [
      ['bash', '${'.repeat(20_000)],
      ['md', '['.repeat(40_000)],
      ['md', '[a]('.repeat(10_000)],
      ['html', '<a '.repeat(15_000)],
      ['ts', '"\\'.repeat(20_000)],
      ['yaml', 'a: '.repeat(15_000)],
    ];
    const start = performance.now();
    for (const [lang, src] of cases) expect(join(highlightCode(lang, src))).toBe(src);
    expect(performance.now() - start).toBeLessThan(2000);
  });

  it('maps aliases and uses role classes only', () => {
    expect(highlightLanguage('TSX')).toBe('js');
    expect(highlightLanguage('yml')).toBe('yaml');
    expect(highlightLanguage('sh')).toBe('bash');
    expect(highlightLanguage('toString')).toBeNull();
    for (const cls of Object.values(HIGHLIGHT_CLASSES)) expect(cls).toMatch(/^text-th-[a-z0-9]+( italic)?$/);
  });
});
