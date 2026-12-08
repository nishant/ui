// What kind of file a name and MIME type are, for ChatFileTile and FileViewer. Pure: no directive, no React, so a
// server can call it from `nish-ui/chat`.

/** How a file is shown: its tile icon and the viewer's mode. */
export type ChatFileKind = 'markdown' | 'code' | 'text' | 'image' | 'pdf' | 'data' | 'other';

const EXT_KIND: Record<string, ChatFileKind> = {};
const EXT_LANG: Record<string, string> = {};

function add(kind: ChatFileKind, list: string, lang?: (ext: string) => string) {
  for (const ext of list.split(' ')) {
    EXT_KIND[ext] = kind;
    if (lang) EXT_LANG[ext] = lang(ext);
  }
}

add('markdown', 'md markdown mdx', () => 'markdown');
add('image', 'png jpg jpeg gif webp avif bmp ico svg heic heif');
add('pdf', 'pdf');
add('data', 'json jsonc json5 jsonl ndjson geojson', () => 'json');
add('data', 'yaml yml', () => 'yaml');
add('data', 'csv tsv toml ini env');
add('code', 'ts tsx js jsx mjs cjs mts cts', (e) => e);
add('code', 'py pyi', () => 'python');
add('code', 'sh bash zsh', () => 'bash');
add('code', 'ps1 psm1', () => 'powershell');
add('code', 'css scss less', (e) => e);
add('code', 'html htm xml svgz xhtml vue plist', () => 'html');
add('code', 'sql', () => 'sql');
add('code', 'go', () => 'go');
add('code', 'rs', () => 'rust');
add('code', 'diff patch', () => 'diff');
add('code', 'java kt kts c h cpp hpp cc cs rb php swift lua r dart scala gradle dockerfile makefile');
add('text', 'txt text log out rst adoc');

/** The lower-case extension of a file name (`a.test.TS` → `ts`), or `''`. A name like `Dockerfile` is its own
 *  extension. */
function extOf(name: string): string {
  const base = String(name ?? '').split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return base.toLowerCase();
  return base.slice(dot + 1).toLowerCase();
}

/** The kind of a file from its name and, when given, its MIME type: `markdown | code | text | image | pdf | data |
 *  other`. The MIME type wins for images, PDFs, Markdown, JSON and plain text; otherwise the extension decides. */
export function fileKindOf(name: string, mime?: string | null): ChatFileKind {
  const m = String(mime ?? '').toLowerCase().split(';')[0]!.trim();
  if (m.startsWith('image/')) return 'image';
  if (m === 'application/pdf') return 'pdf';
  if (m === 'text/markdown' || m === 'text/x-markdown') return 'markdown';
  if (m === 'application/json' || m.endsWith('+json') || m === 'text/csv') return 'data';
  const byExt = EXT_KIND[extOf(name)];
  if (byExt) return byExt;
  if (m.startsWith('text/')) return 'text';
  return 'other';
}

/** The highlighter's language word for a file name (`a.ts` → `ts`, `run.sh` → `bash`), or `''` when the
 *  extension has no highlighter. */
export function fileLangOf(name: string): string {
  return EXT_LANG[extOf(name)] ?? '';
}

/** The short label of a file's type for a tile's meta line: the extension upper-cased (`MD`, `JSON`) when it has
 *  one of at most 5 characters, else `''`. */
export function fileExtLabel(name: string): string {
  const base = String(name ?? '').split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || base.length - dot - 1 > 5) return '';
  return base.slice(dot + 1).toUpperCase();
}
